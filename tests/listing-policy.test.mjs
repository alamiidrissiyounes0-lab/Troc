import test from 'node:test';
import assert from 'node:assert/strict';
import { validateListingInput, canChangeListing } from '../src/domain/listing-policy.js';
const valid = { listingType:'GOODS', title:'Vélo de ville', description:'Vélo en bon état, disponible à Casablanca.', category:'Sport', city:'Casablanca' };
test('accepte une annonce valide de bien', () => assert.deepEqual(validateListingInput(valid), { valid:true }));
test('accepte les services et une valeur estimative facultative', () => assert.equal(validateListingInput({...valid, listingType:'SERVICE', estimatedValue:0}).valid, true));
test('refuse les titres trop courts', () => assert.equal(validateListingInput({...valid, title:'ab'}).code, 'INVALID_TITLE'));
test('refuse les valeurs estimatives négatives', () => assert.equal(validateListingInput({...valid, estimatedValue:-1}).code, 'INVALID_ESTIMATED_VALUE'));
test('refuse la modification par un autre propriétaire', () => assert.deepEqual(canChangeListing({ listing:{ownerUserId:'u1',status:'PUBLISHED'}, actorUserId:'u2', nextStatus:'ARCHIVED' }), {allowed:false,code:'FORBIDDEN'}));
test('autorise le propriétaire à archiver une annonce publiée', () => assert.deepEqual(canChangeListing({ listing:{ownerUserId:'u1',status:'PUBLISHED'}, actorUserId:'u1', nextStatus:'ARCHIVED' }), {allowed:true}));
test('bloque le changement de statut d’une annonce réservée', () => assert.equal(canChangeListing({ listing:{ownerUserId:'u1',status:'RESERVED'}, actorUserId:'u1', nextStatus:'ARCHIVED' }).code, 'LISTING_LOCKED'));

test('accepte un don sans aucune contrepartie', () => assert.equal(validateListingInput({...valid, listingMode:'DONATION'}).valid, true));
test('accepte la création d’un prêt contre service avec une description précise', () => assert.equal(validateListingInput({...valid, listingMode:'LOAN_FOR_SERVICE', loanServiceDescription:'Aider à monter une armoire pendant deux heures.'}).valid, true));
test('préserve la validation des annonces historiques de prêt contre service', () => assert.equal(validateListingInput({...valid, listingMode:'LOAN_FOR_SERVICE', loanServiceDescription:'Aider à monter une armoire pendant deux heures.'}, { allowLegacyLoanForService:true }).valid, true));
test('refuse une annonce historique contre service sans description précise', () => assert.equal(validateListingInput({...valid, listingMode:'LOAN_FOR_SERVICE'}, { allowLegacyLoanForService:true }).code, 'INVALID_LOAN_SERVICE_DESCRIPTION'));
test('refuse de classer un service comme objet prêté dans les données historiques', () => assert.equal(validateListingInput({...valid, listingType:'SERVICE', listingMode:'LOAN_FOR_SERVICE', loanServiceDescription:'Aider à monter une armoire pendant deux heures.'}, { allowLegacyLoanForService:true }).code, 'LOAN_REQUIRES_GOODS'));
test('refuse toute contrepartie ajoutée à un don', () => assert.equal(validateListingInput({...valid, listingMode:'DONATION', loanServiceDescription:'Un service en retour.'}).code, 'UNEXPECTED_LOAN_SERVICE_DESCRIPTION'));

test('accepte une annonce SWAP avec un besoin explicite structuré', () => {
 assert.equal(validateListingInput({...valid,wantedTitle:'Ordinateur',wantedDescription:'Portable pour travail'}).valid,true);
});
test('refuse un titre de besoin trop court', () => {
 assert.equal(validateListingInput({...valid,wantedTitle:'x'}).code,'INVALID_WANTED_TITLE');
});
test('refuse les champs de besoin sur une annonce de don ou de prêt', () => {
 assert.equal(validateListingInput({...valid,listingMode:'DONATION',wantedTitle:'Ordinateur'}).code,'WANTED_FIELDS_REQUIRE_EXCHANGE');
});
