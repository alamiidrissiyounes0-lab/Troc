export function createPostgresCommunityRepository(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
  return {
    async createUserReport({reporterUserId,targetType,targetId,category,description}) {
      if (!['LISTING','USER'].includes(targetType) || !['SCAM','PROHIBITED_CONTENT','HARASSMENT','SPAM','OTHER'].includes(category) || typeof description!=='string' || description.trim().length<10 || description.trim().length>2000) throw new Error('INVALID_REPORT');
      if (targetType==='USER' && targetId===reporterUserId) throw new Error('CANNOT_REPORT_SELF');
      const target=targetType==='LISTING'
        ? await pool.query("SELECT id,owner_user_id FROM listings WHERE id=$1 AND status='PUBLISHED'",[targetId])
        : await pool.query("SELECT id FROM users WHERE id=$1 AND account_status='ACTIVE'",[targetId]);
      if (!target.rows[0]) throw new Error('REPORT_TARGET_NOT_FOUND');
      if (targetType==='LISTING' && target.rows[0].owner_user_id===reporterUserId) throw new Error('CANNOT_REPORT_SELF');
      const existing=await pool.query(`SELECT id FROM user_reports WHERE reporter_user_id=$1 AND target_type=$2 AND ${targetType==='LISTING'?'target_listing_id':'target_user_id'}=$3 AND category=$4 AND status='PENDING'`,[reporterUserId,targetType,targetId,category]);
      if(existing.rows[0]) throw new Error('DUPLICATE_REPORT');
      try {
        const r=await pool.query(`INSERT INTO user_reports(reporter_user_id,target_type,target_listing_id,target_user_id,category,description)
          VALUES($1,$2,$3,$4,$5,$6) RETURNING id,target_type,category,status,created_at`,[reporterUserId,targetType,targetType==='LISTING'?targetId:null,targetType==='USER'?targetId:null,category,description.trim()]);
        const x=r.rows[0]; return {id:x.id,targetType:x.target_type,category:x.category,status:x.status,createdAt:x.created_at};
      } catch(error) { if(error.code==='23505') throw new Error('DUPLICATE_REPORT'); throw error; }
    },
    async listAdminReports({status='PENDING',limit=30,offset=0}={}) {
      const safeLimit=Math.min(100,Math.max(1,Number.parseInt(limit,10)||30)); const safeOffset=Math.max(0,Number.parseInt(offset,10)||0);
      const r=await pool.query(`SELECT id,reporter_user_id,target_type,target_listing_id,target_user_id,category,description,status,created_at,reviewed_at FROM user_reports WHERE ($1::text IS NULL OR status=$1) ORDER BY created_at,id LIMIT $2 OFFSET $3`,[status||null,safeLimit,safeOffset]);
      return r.rows.map(x=>({id:x.id,reporterUserId:x.reporter_user_id,targetType:x.target_type,targetId:x.target_type==='LISTING'?x.target_listing_id:x.target_user_id,category:x.category,description:x.description,status:x.status,createdAt:x.created_at,reviewedAt:x.reviewed_at}));
    },
    async reviewUserReport({reportId,moderatorUserId,decision,reason}) {
      if(!['REVIEWED','DISMISSED','ACTION_TAKEN'].includes(decision)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>1000) throw new Error('INVALID_REPORT_REVIEW');
      const client=await pool.connect();
      try { await client.query('BEGIN'); const r=await client.query("UPDATE user_reports SET status=$2,reviewed_at=now() WHERE id=$1 AND status='PENDING' RETURNING id,status,reviewed_at",[reportId,decision]);
        if(!r.rows[0]) { await client.query('ROLLBACK'); return null; }
        await client.query('INSERT INTO user_report_events(report_id,moderator_user_id,decision,reason) VALUES($1,$2,$3,$4)',[reportId,moderatorUserId,decision,reason.trim()]); await client.query('COMMIT');
        return {id:r.rows[0].id,status:r.rows[0].status,reviewedAt:r.rows[0].reviewed_at};
      } catch(e) { try{await client.query('ROLLBACK')}catch{} throw e; } finally {client.release();}
    },
    async blockUser(blockerUserId,blockedUserId) {
      if(blockerUserId===blockedUserId) throw new Error('CANNOT_BLOCK_SELF');
      const [first, second] = [blockerUserId, blockedUserId].sort();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // Same transaction-scoped advisory lock as exchange workflow pair checks.
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${first}:${second}`]);
        const r=await client.query(`INSERT INTO user_blocks(blocker_user_id,blocked_user_id) SELECT $1,id FROM users WHERE id=$2 AND account_status='ACTIVE' ON CONFLICT DO NOTHING RETURNING blocked_user_id,created_at`,[blockerUserId,blockedUserId]);
        let result = r.rows[0];
        if (!result) {
          const exists=await client.query('SELECT created_at FROM user_blocks WHERE blocker_user_id=$1 AND blocked_user_id=$2',[blockerUserId,blockedUserId]);
          if(!exists.rows[0]) throw new Error('BLOCK_TARGET_NOT_FOUND');
          result = { blocked_user_id: blockedUserId, created_at: exists.rows[0].created_at };
        }
        await client.query('COMMIT');
        return {blockedUserId:result.blocked_user_id,createdAt:result.created_at};
      } catch(error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async unblockUser(blockerUserId,blockedUserId) {
      if (blockerUserId === blockedUserId) return false;
      const [first, second] = [blockerUserId, blockedUserId].sort();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${first}:${second}`]);
        const r = await client.query('DELETE FROM user_blocks WHERE blocker_user_id=$1 AND blocked_user_id=$2', [blockerUserId,blockedUserId]);
        await client.query('COMMIT');
        return r.rowCount > 0;
      } catch(error) { try { await client.query('ROLLBACK'); } catch {} throw error; }
      finally { client.release(); }
    },
    async listUserBlocks(blockerUserId) { const r=await pool.query('SELECT blocked_user_id,created_at FROM user_blocks WHERE blocker_user_id=$1 ORDER BY created_at DESC',[blockerUserId]); return r.rows.map(x=>({blockedUserId:x.blocked_user_id,createdAt:x.created_at})); },
    async isBlockedEitherDirection(userA,userB) { const r=await pool.query('SELECT 1 FROM user_blocks WHERE (blocker_user_id=$1 AND blocked_user_id=$2) OR (blocker_user_id=$2 AND blocked_user_id=$1) LIMIT 1',[userA,userB]); return Boolean(r.rows[0]); }
  };
}
