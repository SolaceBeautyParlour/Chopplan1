// Ingredient-level screening only. Plain ingredients still require label and cross-contact checks.
export const allergens=['Peanuts','Tree nuts','Fish','Shellfish','Eggs','Milk','Wheat','Gluten','Soy','Sesame','Mustard','Celery','Sulphites','Lupin','Molluscs'];
const direct={peanuts:['groundnut'], 'tree nuts':[],fish:['fish','tilapia','koobi','momoni','sardine'],shellfish:[],eggs:['eggs'],milk:['milk','cheese','butter'],wheat:['flour','bread','pasta','wrap','noodles'],gluten:['flour','bread','pasta','wrap','noodles'],soy:[],sesame:[],mustard:[],celery:[],sulphites:[],lupin:[],molluscs:[]};
// Only these plain ingredients have a known composition in the recipe model.
// Everything else is treated as unknown, not as allergen-free.
const plain=new Set('rice beans yam plantain cassava gari maize maize_dough cassava_dough tomato onion pepper kontomire garden_eggs okro groundnut palm_oil oil chicken goat tilapia koobi sardine eggs gizzard palm_nut momoni cocoyam millet sugar ginger garlic cabbage carrot milk banana fish beef pork egusi hibiscus coconut oats lime ayoyo cassava_flour yam_flour potato lettuce cucumber waakye_leaves'.split(' '));
// Cooking oils: only the allergens an oil can plausibly carry block it. Every other allergy passes (still check the label).
const oilRisk={oil:['peanuts','tree nuts','soy','sesame','mustard','lupin'],palm_oil:[]};
// Processed fish, dairy and grain products may contain additional allergens.
for(const k of ['maize_dough','cassava_dough','gari','koobi','sardine','momoni','palm_nut','oil','palm_oil','oats','cassava_flour','yam_flour','egusi','milk'])plain.delete(k);
const alias={'tomatoes':'tomato','onions':'onion','groundnut paste':'groundnut','peanuts':'groundnut','sardines':'sardine','maize dough':'maize_dough','cassava dough':'cassava_dough','palm nut concentrate':'palm_nut','tomato paste':'paste','vegetable oil':'oil','palm oil':'palm_oil','garden eggs':'garden_eggs','seasoning':'seasoning','pork':'pork','fish':'fish'};
// Recipe steps can name foods that are not in the ingredient list (momoni, stock, shito), so read them too.
const stock='stocks?\\b|stock cubes?|bouillon';
const mentioned={peanuts:'groundnuts?|peanuts?','tree nuts':'cashews?|almonds?|tiger ?nuts?',fish:'fish|momoni|koobi|sardines?|tuna|herrings?|anchov\\w*|shito|'+stock,shellfish:'shrimps?|prawns?|crabs?|shellfish|shito|'+stock,eggs:'(?<!garden[ -])eggs?\\b|mayonnaise',milk:'milk|butter\\b|cheese|cream\\b|yogh?urt',wheat:'wheat|(?<!millet |cassava |maize |rice |yam |corn )flour|bread\\w*|pasta|spaghetti|noodles?|'+stock,gluten:'wheat|barley|(?<!millet |cassava |maize |rice |yam |corn )flour|bread\\w*|pasta|spaghetti|noodles?|'+stock,soy:'soya?\\b|margarine|'+stock,sesame:'sesame',mustard:'mustard|curry|'+stock,celery:'celery|curry|'+stock};
// Breakfast dishes never go into lunch or dinner.
export const isBreakfast=r=>r[1]==='Breakfast';
export const fits=(r,slot)=>slot==='Breakfast'||!isBreakfast(r);
export function screen(recipe,prefs,names={}){
 const keys=Object.keys(recipe[4]||{}), reasons=[];
 if(!keys.length)return {ok:false,reasons:['Missing ingredients']};
 const selected=(prefs.allergies||[]).map(x=>String(x).toLowerCase().trim());
 if(String(prefs.custom||'').trim())reasons.push('Custom allergy requires manual review');
 for(const a of selected){if(!(a in direct)){reasons.push('Unknown allergy: '+a);continue;}for(const k of keys){if(direct[a].includes(k))reasons.push(a+': '+k);else if(!plain.has(k)&&!(k in oilRisk&&!oilRisk[k].includes(a)))reasons.push('Unverified ingredient: '+k);}if(mentioned[a]&&new RegExp('\\b(?:'+mentioned[a]+')','i').test(recipe[5]||''))reasons.push(a+': mentioned in recipe steps');}
 const dislikes=[...(prefs.dislikes||[]),...String(prefs.customDislike||'').split(',')].map(x=>String(x).trim().toLowerCase()).filter(Boolean);
 for(const w of dislikes){let k=alias[w]||w.replaceAll(' ','_');if(keys.some(x=>x===k||String(names[x]||'').toLowerCase()===w))reasons.push('Disliked ingredient: '+w);}
 const animal=['fish','tilapia','koobi','momoni','sardine','shito','chicken','goat','gizzard','beef','pork'];
 if(prefs.diet==='Vegetarian'&&keys.some(k=>animal.includes(k)||['seasoning','dawadawa'].includes(k)))reasons.push('Not verified vegetarian');
 if(prefs.diet==='No Pork'&&keys.some(k=>k==='pork'||['seasoning','shito','bread'].includes(k)))reasons.push('Pork content unverified');
 if(prefs.diet==='Halal'&&keys.some(k=>['pork','chicken','goat','gizzard','beef','shito','seasoning','bread','mayo'].includes(k)))reasons.push('Halal sourcing unverified');
 return {ok:reasons.length===0,reasons:[...new Set(reasons)]};
}
