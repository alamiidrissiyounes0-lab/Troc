/** Run a Node child process and resolve only after its stdio has closed. */
export function runNodeScript(args, {
  spawnProcess,
  nodeExecutable = process.execPath,
  env = process.env,
  stdio = 'inherit'
}) {
  if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string')) {
    throw new TypeError('NODE_ARGUMENTS_REQUIRED');
  }
  if (typeof spawnProcess !== 'function') throw new TypeError('SPAWN_PROCESS_REQUIRED');
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawnProcess(nodeExecutable, args, { stdio, env });
    } catch (error) {
      reject(error);
      return;
    }
    let settled = false;
    child.once('error', error => {
      if (settled) return;
      settled = true;
      reject(error);
    });
    child.once('close', (code, signal) => {
      if (settled) return;
      settled = true;
      resolve({ code, signal });
    });
  });
}
