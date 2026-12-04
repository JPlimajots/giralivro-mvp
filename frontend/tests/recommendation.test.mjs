import { test } from 'node:test';
import { recommendListings, countGenres, distanceKm, preferredModalities } from '../src/services/recommendation.js';
import assert from 'node:assert/strict';

test('recomendação por conteúdo: ordena, explica, aprende e respeita rejeições', () => {
const me='u1', now=new Date('2026-12-04T12:00:00Z');
const base={status:'ATIVO', condition:'BOM', created_at:'2026-11-01T00:00:00Z', owner:{lat:-8.05,lng:-34.90}};
const L=[
 {...base,id:'a',user_id:'u2',book_id:'b1',transaction_type:'TROCA',books:{genre:'Fantasia'}},
 {...base,id:'b',user_id:'u2',book_id:'b2',transaction_type:'VENDA',books:{genre:'Terror'}},
 {...base,id:'c',user_id:'u3',book_id:'b3',transaction_type:'DOACAO',books:{genre:'Romance'}},
 {...base,id:'d',user_id:me,book_id:'b4',transaction_type:'TROCA',books:{genre:'Fantasia'}},
 {...base,id:'e',user_id:'u3',book_id:'b5',transaction_type:'TROCA',books:{genre:'Fantasia'},status:'RESERVADO'},
 {...base,id:'f',user_id:'u3',book_id:'b6',transaction_type:'VENDA_TROCA',books:{genre:'Suspense'}, owner:{lat:-8.5,lng:-35.5}},
];
let r=recommendListings({listings:L,userId:me,favoriteGenres:['fantasia'],objectives:['trocar'],wishlistBookIds:['b6'],userCoords:{lat:-8.05,lng:-34.90},now});
assert.deepEqual(r.map(x=>x.id).slice(0,2),['a','f']); assert.deepEqual(r.map(x=>x.id).slice(2).sort(),['b','c']); // own and reserved excluded
assert.match(r[0].reason,/Porque você curte fantasia|Porque você curte Fantasia/);
assert.match(r[1].reason,/lista de desejos/);
// dislike removes listing and penalizes genre
r=recommendListings({listings:L,userId:me,favoriteGenres:['Fantasia'],objectives:['trocar'],dislikedListingIds:['a'],dislikedGenres:{Suspense:2},now});
assert.ok(!r.find(x=>x.id==='a'));
assert.equal(r[r.length-1].id,'f');
// learned genre from views
r=recommendListings({listings:L,userId:me,viewedGenres:{Terror:3},now});
assert.equal(r[0].id,'b'); assert.match(r[0].reason,/tem visto livros de Terror/);
{const d=distanceKm({lat:-8.0170,lng:-34.9480},{lat:-8.1196,lng:-34.9008}); assert.ok(d>12 && d<13.2, String(d));}
assert.deepEqual([...preferredModalities(['Comprar'])],['VENDA','VENDA_TROCA']);
assert.deepEqual(countGenres([{tipo_interacao:'DISLIKE',listings:{books:{genre:'X'}}},{tipo_interacao:'VISUALIZACAO',listings:{books:{genre:'X'}}}],'DISLIKE'),{X:1});
// no signals -> fallback reason
r=recommendListings({listings:[L[1]],userId:me,now}); assert.equal(r[0].reason,'Popular na comunidade');

});
