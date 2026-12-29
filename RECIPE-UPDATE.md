# V7 recipe expansion
171 named entries after removing exact duplicate names. New entries include Ghanaian street food, shawarma, loaded fries, macaroni and cheese, pasta, and traditional dishes. New recipes are household adaptations, not tested culinary standards. Quantities are per person; the recipe viewer scales them. Ingredient prices for new items are illustrative editable estimates, not verified retail quotes.

Research inspiration: Ghana National Commission on Culture, https://ghanaculture.gov.gh/the-ghanaian-kitchen/ and https://ghanaculture.gov.gh/from-farm-forest-coast-and-savannah-the-cultural-foundations-of-ghanaian-cuisine/ ; GhanaianFood.com street food index https://ghanaianfood.com/recipes?category=street-food ; Ghanaian fried yam https://ghanaianfood.com/recipes/fried-yam-chips . Recipes are original household adaptations, not transcriptions. International street-food adaptations are included for availability in Ghana, not claimed as Ghanaian inventions.

Limitations: inherited recipes remain as in V6 and have not all been individually tested or rewritten. Some are serving combinations rather than distinct base recipes. Some new recipes use prepared products and equipment such as an oven. Allergen filtering is not certified; verify all labels and cross-contact. The planner does not guarantee a nutritionally adequate or within-budget week. Refrigerate promptly and follow safe food storage guidance. No public deployment or comprehensive browser testing performed.

Run npm test and npm start with Node 22.13+. See README.md for deployment and outstanding release gates.


# V8 quick-meal expansion and planner update (2026-12-29)
Seven recipes were added: spaghetti stir-fry, vegetable spaghetti stir-fry, Ghana-style instant noodles, instant noodles with egg and vegetables, chicken ramen-style noodle soup, spicy beef ramen-style noodles, and creamy chicken spaghetti. The library now contains 178 entries. Their image-map entries were added in the same order as the recipe data. Ingredient quantities are approximate household adaptations; instant-noodle seasoning sachets require label checks.

The weekly planner now builds separate cooking batches for each selected meal slot, so a lunch recipe is not reused for dinner on the same day. It evaluates 1,400 candidate schedules, balancing recipe-family repetition, ingredient overlap and estimated cost. A live animated progress bar reports the search. The planner may still repeat a batch recipe for a second serving on another day to reduce cooking effort. Browser-level regression testing remains outstanding.
