import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const {base,R}=JSON.parse(readFileSync(new URL('./public/data.json',import.meta.url)));
test('recipe library has at least 100 entries and all ingredients have packs',()=>{assert.ok(R.length>=100);for(let r of R){assert.ok(r[0]&&r[5]);for(let [k,q] of Object.entries(r[4])){assert.ok(base[k],r[0]+': '+k);assert.ok(q>0);assert.ok(base[k][3]>0)}}});
test('pack prices and units are valid',()=>{for(let [k,b] of Object.entries(base)){assert.ok(Number.isFinite(b[2])&&b[2]>=0,k);assert.ok(b[1]&&b[3]>0,k)}});
import {screen,allergens} from './public/safety.mjs';
const recipe=(...keys)=>['test','Meal','',10,Object.fromEntries(keys.map(k=>[k,1])),'cook'];
test('allergy screening rejects direct allergens and unknown compounds',()=>{
 assert.equal(screen(recipe('groundnut'),{allergies:['Peanuts']}).ok,false);
 assert.equal(screen(recipe('eggs'),{allergies:['Eggs']}).ok,false);
 assert.equal(screen(recipe('rice','onion'),{allergies:['Peanuts']}).ok,true);
 for(const a of allergens)assert.equal(screen(recipe('seasoning'),{allergies:[a]}).ok,false,a);
 assert.equal(screen(recipe('rice'),{allergies:[],custom:'mustard'}).ok,false);
 assert.equal(screen(recipe('rice'),{allergies:['unknown']}).ok,false);
});
test('diet and dislike exclusions',()=>{
 assert.equal(screen(recipe('chicken'),{diet:'Vegetarian'}).ok,false);
 assert.equal(screen(recipe('pork'),{diet:'No Pork'}).ok,false);
 assert.equal(screen(recipe('tomato'),{dislikes:['Tomatoes']}).ok,false);
});
const {retailQuotes}=JSON.parse(readFileSync(new URL('./public/data.json',import.meta.url)));
test('retail quotes have compatible units, source and full pack prices',()=>{
 for(const [k,q] of Object.entries(retailQuotes)){assert.ok(base[k]);assert.equal(q.unit,base[k][1]);assert.ok(q.quantity>0&&q.price>0);assert.match(q.url,/^https:\/\//);assert.ok(q.checked&&q.description);}
 assert.equal(retailQuotes.eggs.quantity,30);assert.equal(retailQuotes.eggs.price,75);
});
import {existsSync} from 'node:fs';
import {dish,ingredient} from './public/images.mjs';
test('every recipe has an image file and every ingredient thumbnail exists',()=>{assert.equal(dish.length,R.length);for(let [f] of dish)assert.ok(existsSync(new URL('./public/img/dishes/'+f,import.meta.url)),f);for(let k of ingredient)assert.ok(existsSync(new URL('./public/img/ing/'+k+'.webp',import.meta.url)),k)});
import {fits} from './public/safety.mjs';
test('breakfast dishes never fit lunch or dinner',()=>{for(let r of R.filter(r=>r[1]==='Breakfast')){assert.equal(fits(r,'Lunch'),false,r[0]);assert.equal(fits(r,'Dinner'),false,r[0]);assert.equal(fits(r,'Breakfast'),true)}});
test('cooking oils block only the allergies they can carry',()=>{
 for(const a of ['Peanuts','Soy','Sesame'])assert.equal(screen(recipe('oil'),{allergies:[a]}).ok,false,a);
 for(const a of ['Fish','Eggs','Milk']){assert.equal(screen(recipe('rice','oil','palm_oil'),{allergies:[a]}).ok,true,a)}
 assert.equal(screen(recipe('palm_oil'),{allergies:['Peanuts']}).ok,true);
});
test('allergens named only in the steps still block a recipe',()=>{
 const r=(text)=>['test','Meal','',10,{rice:1},text];
 assert.equal(screen(r('Add 1 tbsp crumbled momoni.'),{allergies:['Fish']}).ok,false);
 assert.equal(screen(r('Pour in 500 ml stock.'),{allergies:['Celery']}).ok,false);
 assert.equal(screen(r('Serve with shito, eggs or stew.'),{allergies:['Eggs']}).ok,false);
 assert.equal(screen(r('Boil the garden eggs, then cut into 2 cm cubes.'),{allergies:['Eggs','Celery']}).ok,true);
});
