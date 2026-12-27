// Kitchen ingredients. Columns: key | icon | name | place | USDA number | unit | grams per unit | quick answers (in units) | shop pack = grams | days it keeps
// Shelf lives are cautious estimates for planning. Unit g or ml means it is measured by weight or volume.
const ING_TEXT = `
egg|🥚|eggs|Fridge|01123|egg|50|2,4,6,12|pack of 6=300|21
milk|🥛|milk|Fridge|01079|ml|1|250,500,1000,2000|1 litre=1000|5
yog|🍨|plain yoghurt|Fridge|01116|g|1|150,250,500,1000|500 g tub=500|7
ched|🧀|cheddar cheese|Fridge|01009|g|1|50,100,200,400|200 g block=200|21
feta|🧀|feta|Fridge|01019|g|1|50,100,200|200 g tub=200|10
cott|🥣|cottage cheese|Fridge|01012|g|1|100,250,500|250 g tub=250|6
butter|🧈|butter|Fridge|01001|g|1|50,100,250,500|250 g block=250|60
hum|🧆|hummus|Fridge|16158|g|1|50,100,200|200 g tub=200|5
chick|🍗|chicken breast fillets|Fridge|05062|g|1|150,300,500,1000|500 g pack=500|2
thigh|🍗|boneless chicken thighs|Fridge|05096|g|1|150,300,500,1000|500 g pack=500|2
mince|🥩|lean beef mince|Fridge|23562|g|1|250,500,1000|500 g pack=500|2
onion|🧅|onions|Vegetables|11282|onion|110|1,2,4,8|each=110|21
garlic|🧄|garlic cloves|Vegetables|11215|clove|3|2,5,10|1 bulb=30|21
ging|🫚|fresh ginger|Vegetables|11216|g|1|10,30,60|small piece=50|14
tom|🍅|tomatoes|Vegetables|11529|tomato|123|1,2,4,8|each=123|6
car|🥕|carrots|Vegetables|11124|carrot|61|1,3,5,10|each=61|21
pot|🥔|potatoes|Vegetables|11352|potato|170|1,3,5,10|each=170|21
swe|🍠|sweet potatoes|Vegetables|11507|sweet potato|150|1,2,4,6|each=150|14
but|🎃|butternut|Vegetables|11485|g|1|250,500,1000|small butternut=800|21
spin|🥬|spinach|Vegetables|11457|g|1|50,100,200,300|200 g bag=200|4
cab|🥬|cabbage|Vegetables|11109|g|1|150,300,600|half a cabbage=500|10
pep|🫑|peppers|Vegetables|11333|pepper|119|1,2,3|each=119|7
cuc|🥒|cucumber|Vegetables|11205|cucumber|300|0.5,1,2|each=300|6
let|🥗|lettuce|Vegetables|11251|g|1|50,100,200|1 head=250|5
mush|🍄|mushrooms|Vegetables|11260|g|1|100,250,500|250 g punnet=250|5
broc|🥦|broccoli|Vegetables|11090|g|1|150,300,500|1 head=300|5
marrow|🥒|baby marrows|Vegetables|11477|baby marrow|120|1,2,4|each=120|6
avo|🥑|avocados|Vegetables|09037|avocado|150|1,2,4|each=150|4
ban|🍌|bananas|Fruit|09040|banana|118|1,2,4,6|each=118|5
app|🍎|apples|Fruit|09003|apple|182|1,2,4,6|each=182|21
lem|🍋|lemons|Fruit|09150|lemon|58|1,2,3|each=58|21
berry|🫐|frozen berries|Freezer|09054|g|1|100,250,500|500 g bag=500|180
peas|🫛|frozen peas|Freezer|11312|g|1|100,250,500,1000|500 g bag=500|180
mixveg|🥕|frozen mixed vegetables|Freezer|11583|g|1|100,250,500,1000|500 g bag=500|180
hake|🐟|frozen hake fillets|Freezer|15132|g|1|200,400,800|400 g box=400|90
bread|🍞|brown bread|Cupboard|18075|slice|32|2,4,8,16|1 loaf=700|4
flife|🥣|FutureLife|Cupboard|zaflife|g|1|100,250,500|500 g box=500|180
pronu|🥣|ProNutro|Cupboard|zapronu|g|1|100,250,500|500 g box=500|180
weet|🌾|Weet-Bix|Cupboard|zaweet|biscuit|20|4,10,20|450 g box=450|180
roll|🍔|burger rolls|Cupboard|18350|roll|55|1,2,4,6|pack of 6=330|4
wrap|🌯|wraps|Cupboard|18364|wrap|49|1,2,4,6|pack of 6=294|7
rice|🍚|rice|Cupboard|20444|g|1|100,250,500,1000|1 kg bag=1000|365
pasta|🍝|pasta|Cupboard|20120|g|1|100,250,500|500 g pack=500|365
cous|🍚|couscous|Cupboard|20028|g|1|100,250,500|500 g box=500|365
oats|🥣|oats|Cupboard|20038|g|1|100,250,500,1000|500 g bag=500|180
pap|🌽|maize meal|Cupboard|20022|g|1|250,500,1000|1 kg bag=1000|180
flour|🌾|cake flour|Cupboard|20481|g|1|100,250,500,1000|1 kg bag=1000|180
lent|🫘|dry brown lentils|Cupboard|16069|g|1|100,250,500|500 g bag=500|365
cpea|🫘|tins of chickpeas|Cupboard|16358|tin|240|1,2,3,4|tin (400 g)=240|365
kid|🫘|tins of kidney beans|Cupboard|16029|tin|400|1,2,3,4|tin (400 g)=400|365
bbean|🥫|tins of baked beans|Cupboard|16006|tin|410|1,2,3,4|tin (410 g)=410|365
ttom|🥫|tins of chopped tomatoes|Cupboard|11531|tin|400|1,2,3,4|tin (400 g)=400|365
tuna|🐟|tins of tuna in water|Cupboard|15121|tin|120|1,2,3,4|tin (170 g)=120|365
pilch|🐟|tins of pilchards in tomato sauce|Cupboard|15089|tin|400|1,2,3|tin (400 g)=400|365
coco|🥥|tins of coconut milk|Cupboard|12118|tin|400|1,2,3|tin (400 ml)=400|365
tpaste|🍅|tomato paste|Cupboard|11546|g|1|50,100,200|50 g sachet=50|180
pb|🥜|peanut butter|Cupboard|16098|g|1|100,200,400|400 g jar=400|180
nuts|🥜|peanuts|Cupboard|16087|g|1|50,100,250|100 g bag=100|120
seeds|🌻|sunflower seeds|Cupboard|12036|g|1|50,100,250|100 g bag=100|120
rais|🍇|raisins|Cupboard|09298|g|1|50,100,250|250 g bag=250|180
soym|🥛|soya milk|Fridge|16139|ml|1|250,500,1000|1 litre=1000|6
soyy|🍨|plain soya yoghurt|Fridge|16252|g|1|125,250,500|500 g tub=500|7
marg|🧈|plant-based margarine|Fridge|04611|g|1|50,125,250|250 g tub=250|60
tofu|🧊|firm tofu|Fridge|16426|g|1|150,300,600|300 g pack=300|6
syrup|🍯|golden syrup|Cupboard|19304|g|1|50,100,250|500 g tin=500|365
honey|🍯|honey|Cupboard|19296|g|1|50,100,250,500|500 g jar=500|365
oil|🫒|cooking oil|Basics|04506|ml|0.92||bottle=0|365
salt|🧂|salt|Basics|02047|g|1||pack=0|999
pepr|🌶️|black pepper|Basics|02030|g|1||bottle=0|999
curry|🍛|curry powder|Basics|02015|g|1||bottle=0|999
cumin|🧂|ground cumin|Basics|02014|g|1||bottle=0|999
papr|🌶️|paprika|Basics|02028|g|1||bottle=0|999
herb|🌿|dried mixed herbs|Basics|02027|g|1||bottle=0|999
cinn|🧂|cinnamon|Basics|02010|g|1||bottle=0|999
stock|🧊|stock cubes|Basics|06076|g|1||box=0|999
soy|🍶|soy sauce|Basics|16123|ml|1.1||bottle=0|999
vin|🍾|vinegar|Basics|02053|ml|1||bottle=0|999
mayo|🥫|mayonnaise|Basics|04025|g|1||jar=0|90
bakp|🧂|baking powder|Basics|18369|g|1||tub=0|365`;
const ING = Object.fromEntries(ING_TEXT.trim().split('\n').map(l => { const [key, icon, name, place, ndb, unit, gu, qs, pack, days] = l.split('|'), [pl, pg] = pack.split('='); return [key, {key, icon, name, place, food:'u'+ndb, unit, gu:+gu, quick:qs ? qs.split(',').map(Number) : [], pack:pl, packG:+pg, days:+days, basic:place === 'Basics'}]; }));
const PLACES = ['Fridge','Vegetables','Fruit','Freezer','Cupboard','Basics'];
const TOOLS = {pot:['🍲','a pot with a lid'], pan:['🍳','a frying pan'], oven:['🔥','an oven'], dish:['🥘','an oven dish or baking tray'], grater:['🧀','a grater'], sieve:['🥣','a colander or sieve'], blender:['🥤','a blender'], toaster:['🍞','a toaster'], masher:['🥔','a potato masher'], snack:['🥪','a snackwich maker']};

// Recipes. First line: id | icon | name | meals (B L S N) | portions | prep min | cook min | days in fridge | freezes | tools
// Then ingredients ("2x egg" = 2 units, "150 rice" = 150 g or ml), then steps. {12} becomes a 12 minute timer.
const RECIPE_TEXT = `
overnight|🥣|Overnight oats with banana|B|1|5|0|2|0|
60 oats, 150 milk, 80 yog, 1x ban, 15 pb, 5 honey, 1 cinn
Put the oats, milk, yoghurt, peanut butter, honey and cinnamon in a jar or bowl with a lid and stir well.
Close it and leave it in the fridge overnight, or for at least 4 hours.
Slice the banana on top just before you eat. Add a splash of milk if it is too thick.
=
porridge|🥣|Oats with apple and cinnamon|B|1|5|8|0|0|pot
60 oats, 250 milk, 1x app, 20 rais, 15 seeds, 1 cinn, 0.3 salt
Chop the apple into small pieces. Keep a few pieces aside for the top.
Put the oats, milk, apple, raisins, cinnamon, salt and 100 ml water in a pot over medium heat.
Bring to a gentle bubble, then turn the heat down and stir often until thick and creamy. {6}
Spoon into a bowl and top with the seeds and the rest of the apple.
=
scramble|🍳|Scrambled eggs, tomato and toast|B L|1|5|8|0|0|pan toaster
3x egg, 2x bread, 1x tom, 20 milk, 8 butter, 0.5 salt, 0.2 pepr
Beat the eggs with the milk, salt and pepper. Slice the tomato in half.
Melt half the butter in the pan over medium heat. Put the tomato in cut side down until it starts to brown. {3}
Move the tomato to a plate and turn the heat to low. Pour in the eggs and stir slowly until just set, with no runny liquid left. {3}
Toast the bread, spread with the rest of the butter, and serve with the eggs and tomato.
=
pbtoast|🍞|Peanut butter and banana toast|B N|1|5|0|0|0|toaster
2x bread, 30 pb, 1x ban, 5 honey
Toast the bread.
Spread the peanut butter over both slices while they are still warm.
Slice the banana, lay it on top and drizzle with the honey.
=
yogbowl|🫐|Yoghurt bowl with berries and oats|B N|1|5|0|0|0|
250 yog, 80 berry, 35 oats, 15 seeds, 10 honey
Leave the berries at room temperature while you get everything else ready, or warm them for a few seconds.
Spoon the yoghurt into a bowl and add the oats, berries and seeds.
Drizzle with the honey.
=
muffins|🧁|Egg and vegetable muffins|B L N|3|10|22|3|1|oven dish grater
8x egg, 60 ched, 100 spin, 1x pep, 1x onion, 60 milk, 5 oil, 1.5 salt, 0.5 pepr
Heat the oven to 180 °C. Oil 6 holes of a muffin tray, or one small oven dish.
Chop the spinach, pepper and onion finely. Grate the cheese.
Beat the eggs, milk, salt and pepper, then stir in the vegetables and cheese.
Pour into the tray and bake until puffed and firm in the middle. {22}
Cool for a few minutes before taking them out. Keep in the fridge in a closed container.
=
avoegg|🥑|Avocado and egg toast|B L|1|5|8|0|0|pot toaster
2x bread, 0.5x avo, 2x egg, 0.25x lem, 0.5 salt, 0.2 pepr
Put the eggs in a pot, cover with cold water and bring to the boil.
Turn the heat down and simmer, then cool the eggs under cold water. {8}
Toast the bread. Mash the avocado with a squeeze of lemon, the salt and the pepper.
Spread the avocado on the toast. Peel and slice the eggs and put them on top.
=
bananacake|🥞|Banana oat pancakes|B N|1|5|10|1|1|pan
1x ban, 2x egg, 50 oats, 2 bakp, 1 cinn, 5 oil, 60 yog, 5 honey
Mash the banana with a fork until smooth. Beat in the eggs, then the oats, baking powder and cinnamon.
Leave the batter to thicken. {5}
Heat a little oil in the pan over medium-low heat. Add spoonfuls of batter and cook until bubbles show on top. {3}
Flip them and cook the other side until golden and set in the middle. {2}
Serve with the yoghurt and honey.
=
chickwrap|🌯|Chicken and salad wraps|L|3|15|12|3|0|pan
450 chick, 6x wrap, 100 yog, 1x cuc, 2x tom, 100 let, 0.5x lem, 10 oil, 3 papr, 2 cumin, 2 salt
Cut the chicken into strips. Mix with the paprika, cumin, salt and half the oil.
Heat the rest of the oil in the pan over medium-high heat. Fry the chicken, turning, until browned and no longer pink inside. {10}
Mix the yoghurt with the lemon juice. Slice the cucumber, tomatoes and lettuce.
For eating now, spread yoghurt on the wraps, fill and roll.
For lunchboxes, let the chicken cool, then pack the filling, yoghurt and wraps separately. Roll them up when you eat so they stay crisp.
=
chickrice|🍗|Chicken, rice and broccoli boxes|L S|3|15|25|3|1|pot pan
500 chick, 240 rice, 300 broc, 2x car, 2x garlic, 30 soy, 15 honey, 15 oil, 1 pepr
Rinse the rice. Put it in the pot with 480 ml water, bring to the boil, cover and cook on low heat. {12}
Cut the broccoli into florets and slice the carrots thinly. Put them on top of the rice, cover again and steam. {5}
Cut the chicken into cubes and chop the garlic. Mix the soy sauce and honey in a cup.
Heat the oil in the pan and fry the chicken until browned and no longer pink inside. {9}
Add the garlic for a minute, then pour in the soy mixture and let it bubble until sticky.
Divide everything between containers. Cool, and put them in the fridge within an hour.
=
tunapasta|🍝|Tuna pasta salad|L|3|15|12|3|0|pot sieve
240 pasta, 3x tuna, 150 yog, 40 mayo, 0.5x cuc, 1x pep, 100 peas, 0.5x lem, 2 salt, 1 pepr
Boil a pot of salted water and cook the pasta until just soft. {10}
Add the peas for the last minute, then drain and rinse under cold water.
Drain the tuna. Chop the cucumber and pepper into small cubes.
Mix the yoghurt, mayonnaise, lemon juice, salt and pepper in a big bowl.
Stir in the pasta, peas, tuna and vegetables. Keep it cold until you eat it.
=
couscousbox|🥗|Chickpea and feta couscous|L S|3|15|5|3|0|
200 cous, 2x cpea, 100 feta, 1x cuc, 3x tom, 0.5x onion, 1x lem, 30 oil, 2 cumin, 2 salt, 1 herb
Put the couscous and salt in a bowl. Pour over 250 ml boiling water, cover and leave. {5}
Drain and rinse the chickpeas. Chop the cucumber, tomatoes and onion finely.
Fluff the couscous with a fork. Stir in the oil, lemon juice, cumin and herbs.
Mix in the chickpeas and vegetables, then crumble the feta over the top.
=
lentilsoup|🍲|Lentil and carrot soup|L S|4|10|35|3|1|pot
300 lent, 4x car, 1x onion, 3x garlic, 1x ttom, 10 oil, 8 stock, 3 cumin, 2 papr, 1 pepr, 4x bread
Rinse the lentils in cold water. Chop the onion, carrots and garlic.
Heat the oil in the pot over medium heat and cook the onion and carrots until soft. {6}
Stir in the garlic, cumin and paprika for one minute.
Add the lentils, tomatoes, stock cubes and 1.2 litres of water. Bring to the boil, then simmer with the lid half on until the lentils are soft. {28}
Season with pepper, thin with a little water if you like, and serve with the bread.
=
eggfriedrice|🍚|Egg fried rice with vegetables|L S|2|10|20|2|0|pot pan
170 rice, 4x egg, 250 mixveg, 1x onion, 2x garlic, 25 soy, 15 oil, 0.5 pepr
Cook the rice in 340 ml water with the lid on, over low heat, until the water is gone. {12}
Spread the rice on a plate to cool while you chop the onion and garlic.
Heat half the oil in the pan. Scramble the eggs until fully set, then take them out.
Add the rest of the oil and fry the onion and frozen vegetables until hot and tender. {5}
Add the garlic and rice and fry, stirring, until the rice is steaming hot. {3}
Stir in the soy sauce, pepper and eggs.
=
beantoast|🥫|Baked beans and cheese on toast|B L S|1|3|6|0|0|pot toaster grater
0.5x bbean, 2x bread, 40 ched
Warm the beans in a small pot over medium heat, stirring now and then. {5}
Toast the bread and grate the cheese.
Spoon the beans over the toast and top with the cheese.
=
chickmayo|🥪|Chicken mayo sandwiches|L|2|10|14|2|0|pot
250 chick, 4x bread, 40 mayo, 40 yog, 60 let, 0.5 pepr, 1 salt
Put the chicken in the pot, cover with water and bring to a simmer. Cook until no longer pink in the thickest part. {13}
Take it out, let it cool a little, then shred it with two forks.
Mix with the mayonnaise, yoghurt, salt and pepper.
Fill the bread with lettuce and chicken. Keep the sandwiches cold until you eat them.
=
hummuswrap|🌯|Hummus, egg and vegetable wrap|L N|1|10|9|1|0|pot grater
2x wrap, 60 hum, 2x egg, 1x car, 40 spin, 0.25x cuc
Boil the eggs, then cool them under cold water and peel them. {9}
Grate the carrot and slice the cucumber.
Spread hummus over the wraps. Add the spinach, carrot, cucumber and sliced eggs, then roll them up tightly.
=
cottpotato|🥔|Baked potato with tuna and cottage cheese|L S|2|5|50|0|0|oven dish
4x pot, 2x tuna, 200 cott, 1x tom, 0.5x cuc, 5 oil, 1 salt, 0.5 pepr
Heat the oven to 200 °C. Wash the potatoes, prick them with a fork and rub with the oil and salt.
Bake until soft all the way through. In a microwave, cook for about 10 minutes instead, turning once. {50}
Drain the tuna and mix it with the cottage cheese and pepper. Chop the tomato and cucumber.
Cut the potatoes open and fill them. Serve with the tomato and cucumber.
=
bolognese|🍝|Spaghetti bolognese with hidden vegetables|S L|4|15|35|3|1|pot pan grater sieve
500 mince, 320 pasta, 2x car, 1x onion, 1x marrow, 3x garlic, 2x ttom, 50 tpaste, 10 oil, 4 stock, 3 herb, 2 salt, 1 pepr, 60 ched
Chop the onion and garlic. Grate the carrots and baby marrow.
Heat the oil in the pan and cook the onion, carrots and marrow until soft. {6}
Add the mince and break it up until there is no pink left. {7}
Stir in the garlic, tomato paste and herbs, then the tomatoes and stock cube. Simmer gently until thick. {20}
Meanwhile, boil the pasta in salted water until just soft, then drain. {10}
Season the sauce, spoon it over the pasta and grate the cheese on top.
=
chickencurry|🍛|Chicken and chickpea curry|S L|4|15|30|3|1|pot pan
500 thigh, 1x cpea, 1x ttom, 1x coco, 2x onion, 4x garlic, 20 ging, 150 spin, 15 oil, 12 curry, 3 cumin, 3 salt, 260 rice
Chop the onions, garlic and ginger. Cut the chicken into bite-size pieces.
Heat the oil in the pan and cook the onions until golden. {8}
Add the garlic, ginger, curry powder and cumin and stir for one minute.
Add the chicken and stir until the outside is no longer pink. {4}
Pour in the tomatoes and coconut milk, add the drained chickpeas and salt, and simmer until the chicken is cooked through. {18}
Meanwhile, cook the rice in 520 ml water with the lid on, over low heat. {12}
Stir the spinach into the curry until it wilts, then serve with the rice.
=
hakebake|🐟|Baked hake with lemon and potatoes|S|2|10|40|1|0|oven dish
400 hake, 4x pot, 200 broc, 1x lem, 2x garlic, 20 oil, 2 papr, 2 salt, 1 pepr
Heat the oven to 200 °C. Thaw the hake in the fridge beforehand, or use it frozen and add about 8 minutes.
Cut the potatoes into small wedges. Toss with half the oil, the paprika and half the salt, and roast. {22}
Chop the garlic and mix it with the rest of the oil and the juice of half the lemon.
Add the broccoli and hake to the tray and spoon the garlic oil over the top.
Bake until the fish turns white and flakes easily with a fork. {15}
Serve with the rest of the lemon.
=
chilli|🌶️|Beef and bean chilli|S L|4|10|35|3|1|pot pan
400 mince, 2x kid, 1x ttom, 50 tpaste, 1x onion, 1x pep, 3x garlic, 10 oil, 5 cumin, 5 papr, 4 stock, 2 salt, 240 rice, 100 yog
Chop the onion, pepper and garlic.
Heat the oil in the pan and cook the onion and pepper until soft. {5}
Add the mince and cook until there is no pink left, breaking it up. {7}
Stir in the garlic, cumin, paprika and tomato paste for one minute.
Add the tomatoes, drained beans, stock cube, salt and 150 ml water. Simmer until thick. {20}
Meanwhile, cook the rice in 480 ml water with the lid on, over low heat. {12}
Serve the chilli on the rice with a spoon of yoghurt.
=
traybake|🍗|One-tray chicken and sweet potato|S L|3|15|35|3|0|oven dish
500 thigh, 3x swe, 2x pep, 1x onion, 200 broc, 25 oil, 4 papr, 3 herb, 3 salt, 1 pepr
Heat the oven to 200 °C. Cut the sweet potatoes into 2 cm cubes, and the peppers and onion into chunks.
Toss them on the tray with half the oil and half the seasoning. Roast. {15}
Mix the chicken with the rest of the oil and seasoning. Add it to the tray with the broccoli.
Roast until the chicken is browned, cooked through and its juices run clear. {20}
=
stirfry|🥢|Beef and cabbage stir-fry|S L|3|10|18|3|1|pot pan
400 mince, 350 cab, 2x car, 1x onion, 3x garlic, 15 ging, 40 soy, 10 honey, 10 oil, 210 rice
Cook the rice in 420 ml water with the lid on, over low heat. {12}
Slice the cabbage, carrots and onion thinly. Chop the garlic and ginger.
Heat the oil in the pan on high and fry the mince until browned, with no pink left. {7}
Add the garlic and ginger for a minute, then the vegetables. Stir until just tender. {5}
Mix in the soy sauce and honey, and serve on the rice.
=
pilchardpap|🐟|Pilchards in tomato with pap|S|3|10|30|2|0|pot pan
1x pilch, 240 pap, 1x onion, 2x tom, 200 spin, 1x garlic, 10 oil, 2 curry, 2 salt
Bring 850 ml water and the salt to the boil in the pot.
Slowly whisk in the maize meal so there are no lumps. Cover and cook on low heat, stirring every few minutes. {25}
Meanwhile, chop the onion, tomatoes and garlic. Heat the oil in the pan and cook the onion until soft. {5}
Add the garlic, curry powder and tomatoes and cook until saucy. {5}
Add the pilchards with their sauce and the spinach. Heat gently until bubbling, without breaking up the fish too much. {5}
Serve with the pap.
=
butternutpasta|🎃|Creamy butternut and spinach pasta|S L|3|15|25|3|0|pot masher sieve grater
600 but, 270 pasta, 200 cott, 60 ched, 150 spin, 2x garlic, 15 butter, 4 stock, 1 pepr
Peel the butternut and cut it into small cubes. Boil until very soft, then lift it out and keep the water. {14}
Cook the pasta in the same water until just soft. Keep a cup of the water, then drain. {10}
Melt the butter in the empty pot and cook the chopped garlic for one minute.
Add the butternut, stock cube, cottage cheese and pepper. Mash until smooth, adding some of the pasta water.
Stir in the spinach until it wilts, then the pasta and grated cheese.
=
frittata|🥚|Potato and pepper frittata|S L B|3|10|25|3|0|pan grater
8x egg, 3x pot, 1x pep, 1x onion, 80 ched, 15 oil, 2 salt, 1 pepr
Peel the potatoes and slice them thinly. Slice the pepper and onion.
Heat the oil in the pan over medium-low heat. Cook the potatoes and onion with the lid on, turning now and then, until soft. {14}
Add the pepper and cook a little longer. {3}
Beat the eggs with the salt, pepper and grated cheese. Pour them into the pan.
Cover and cook on low heat until the egg is set all the way through. {8}
=
lentilcurry|🍛|Coconut lentil curry|S L|4|10|35|3|1|pot pan
280 lent, 1x coco, 1x ttom, 1x onion, 3x garlic, 15 ging, 200 spin, 10 oil, 12 curry, 3 salt, 240 rice
Rinse the lentils. Chop the onion, garlic and ginger.
Heat the oil in the pan and cook the onion until soft. {5}
Add the garlic, ginger and curry powder and stir for one minute.
Add the lentils, tomatoes, coconut milk, salt and 600 ml water. Simmer, stirring now and then, until the lentils are soft. {28}
Meanwhile, cook the rice in 480 ml water with the lid on, over low heat. {12}
Stir in the spinach until it wilts, then serve with the rice.
=
shepherd|🥧|Cottage pie|S L|4|20|45|3|1|pot pan oven dish masher
500 mince, 6x pot, 250 mixveg, 1x onion, 2x garlic, 50 tpaste, 100 milk, 25 butter, 8 stock, 10 oil, 2 herb, 1 salt, 1 pepr
Peel the potatoes, cut them into chunks and boil until soft. {16}
Chop the onion and garlic. Heat the oil in the pan and cook the onion until soft. {5}
Add the mince and cook until there is no pink left. {7}
Stir in the garlic, tomato paste, herbs, stock cubes, vegetables and 200 ml water. Simmer until thick. {8}
Heat the oven to 200 °C. Drain the potatoes and mash them with the milk, butter, salt and pepper.
Put the mince in the oven dish, spread the mash on top and bake until golden. {25}
=
smoothie|🥤|Peanut butter banana smoothie|N B|1|5|0|0|0|blender
1x ban, 250 milk, 20 pb, 25 oats
Put everything in the blender.
Blend until smooth. Add a little water or milk if it is too thick.
=
applepb|🍎|Apple slices with peanut butter|N|1|3|0|0|0|
1x app, 20 pb
Cut the apple into slices and take out the core.
Serve with the peanut butter for dipping.
=
trailmix|🥜|Peanut and raisin mix|N|4|5|0|14|0|
120 nuts, 80 rais, 40 seeds
Mix everything together.
Divide into four small containers or bags. Keep them somewhere cool and dry.
=
roastpeas|🫘|Crunchy roast chickpeas|N|3|5|35|2|0|oven dish sieve
2x cpea, 15 oil, 3 papr, 2 cumin, 1 salt
Heat the oven to 200 °C. Drain and rinse the chickpeas, then dry them very well with a clean cloth.
Toss with the oil, paprika, cumin and salt on a baking tray.
Roast until crisp and golden, shaking the tray halfway. {35}
Let them cool before you pack them.
=
hummusveg|🥕|Carrot and cucumber with hummus|N|1|5|0|0|0|
2x car, 0.25x cuc, 60 hum
Cut the carrots and cucumber into sticks.
Serve with the hummus.
=
eggsnack|🥚|Boiled eggs and fruit|N B|2|2|9|3|0|pot
4x egg, 2x app, 0.5 salt
Put the eggs in a pot, cover with cold water and bring to the boil.
Simmer, then cool them in cold water. {9}
Peel them when you want to eat, with a pinch of salt and an apple. Keep unpeeled eggs in the fridge.
=
tofuscram|🍳|Tofu scramble on toast|B L|1|5|9|0|0|pan toaster
150 tofu, 2x bread, 1x tom, 40 spin, 0.5x onion, 8 oil, 1 curry, 0.8 salt, 0.3 pepr
Pat the tofu dry with a clean cloth and crumble it with your hands. Chop the onion and tomato.
Heat the oil in the pan over medium heat and cook the onion until soft. {3}
Add the tofu, curry powder, salt and pepper and fry until lightly golden. {4}
Stir in the tomato and spinach until the spinach wilts. {2}
Toast the bread and spoon the tofu on top.
=
beanchilli|🌶️|Three-bean chilli with rice|S L|4|10|30|3|1|pot pan
2x kid, 1x cpea, 1x bbean, 1x ttom, 1x onion, 1x pep, 2x car, 3x garlic, 12 oil, 5 cumin, 5 papr, 2 salt, 240 rice
Chop the onion, pepper, carrots and garlic into small pieces.
Heat the oil in the pan and cook the onion, pepper and carrots until soft. {7}
Stir in the garlic, cumin and paprika for one minute.
Drain the kidney beans and chickpeas. Add them with the baked beans, tomatoes, salt and 100 ml water. Simmer until thick. {20}
Meanwhile, cook the rice in 480 ml water with the lid on, over low heat. {12}
Serve the chilli on the rice.
=
tofustir|🥢|Ginger tofu and vegetable stir-fry|S L|3|15|18|3|0|pot pan
450 tofu, 300 broc, 2x car, 1x pep, 3x garlic, 20 ging, 45 soy, 15 syrup, 20 oil, 40 nuts, 240 rice
Cook the rice in 480 ml water with the lid on, over low heat. {12}
Press the tofu dry with a clean cloth and cut it into cubes. Slice the vegetables thinly. Chop the garlic and ginger.
Heat half the oil in the pan on medium-high and fry the tofu, turning, until golden. Take it out. {7}
Add the rest of the oil and stir-fry the vegetables until just tender. {5}
Add the garlic and ginger for a minute, then the soy sauce, syrup and tofu. Toss until glossy.
Serve on the rice with the peanuts on top.
=
chickpasta|🍝|Tomato and chickpea pasta|S L|3|10|22|3|1|pot pan sieve
270 pasta, 1x cpea, 1x ttom, 50 tpaste, 150 spin, 1x onion, 3x garlic, 25 oil, 3 herb, 2 salt, 1 pepr
Chop the onion and garlic. Heat the oil in the pan and cook the onion until soft. {5}
Add the garlic, herbs and tomato paste and stir for one minute.
Add the tomatoes, drained chickpeas, salt and pepper and simmer until thick. {12}
Meanwhile, boil the pasta in salted water until just soft, then drain. {10}
Stir the spinach into the sauce until it wilts, then mix in the pasta.
=
chakalaka|🫘|Chakalaka beans with pap|S|3|10|30|3|0|pot pan grater
1.5x bbean, 1x kid, 1x onion, 1x pep, 3x car, 2x tom, 2x garlic, 15 ging, 20 oil, 6 curry, 1 papr, 2 salt, 240 pap
Bring 850 ml water and half the salt to the boil in the pot.
Slowly whisk in the maize meal so there are no lumps. Cover and cook on low heat, stirring every few minutes. {25}
Meanwhile, chop the onion, pepper, tomatoes, garlic and ginger. Grate the carrots.
Heat the oil in the pan and cook the onion and pepper until soft. {5}
Add the garlic, ginger, curry powder and paprika for one minute, then the carrots and tomatoes. Cook until saucy. {6}
Stir in the baked beans, the drained kidney beans and the rest of the salt. Simmer. {8}
Serve with the pap. The chakalaka is also good cold.
=
cpeawrap|🌯|Mashed chickpea and avocado wraps|L|2|12|0|1|0|
1x cpea, 1x avo, 4x wrap, 1x lem, 0.25x onion, 1x car, 60 let, 1 cumin, 1.5 salt, 0.5 pepr
Drain and rinse the chickpeas. Mash them roughly with a fork.
Mash in the avocado, half the lemon juice, the cumin, salt and pepper. Taste and add more lemon if you like.
Chop the onion finely and cut the carrot into thin strips.
Spread the mash over the wraps, add the onion, carrot and lettuce, and roll them up tightly.
=
peacurry|🍛|Potato, pea and lentil curry|S L|4|15|32|3|1|pot
3x pot, 200 lent, 250 peas, 1x ttom, 1x coco, 1x onion, 3x garlic, 20 ging, 10 oil, 12 curry, 3 salt, 4x wrap
Peel the potatoes and cut them into small cubes. Chop the onion, garlic and ginger. Rinse the lentils.
Heat the oil in the pot and cook the onion until soft. {5}
Add the garlic, ginger and curry powder and stir for one minute.
Add the potatoes, lentils, tomatoes, coconut milk, salt and 600 ml water. Simmer until the lentils and potatoes are soft. {25}
Stir in the peas and cook until hot. {3}
Serve with warm wraps for dipping.
=
peanutnoodle|🍝|Peanut pasta with crunchy vegetables|L S|2|12|11|2|0|pot sieve
180 pasta, 70 pb, 30 soy, 15 syrup, 0.5x lem, 1x garlic, 200 cab, 2x car, 0.5x cuc, 20 nuts
Cook the pasta until just soft. Keep half a cup of the water, then drain. {10}
Chop the garlic. Stir it with the peanut butter, soy sauce, syrup, lemon juice and enough of the warm pasta water to make a smooth sauce.
Slice the cabbage very thinly. Cut the carrots and cucumber into thin strips.
Toss everything with the sauce and top with the peanuts. Eat it warm or cold.
=
flifebowl|🥣|FutureLife with banana|B N|1|3|0|0|0|
60 flife, 250 milk, 1x ban, 12 seeds
Stir the FutureLife into the milk until smooth.
Slice the banana on top and add the seeds.
=
weetbowl|🌾|Weet-Bix with banana and nuts|B|1|3|0|0|0|
3x weet, 250 milk, 1x ban, 15 nuts, 5 honey
Put the Weet-Bix in a bowl and pour over the milk, hot or cold.
Top with the sliced banana, chopped peanuts and honey.
=
pronubowl|🥣|ProNutro with apple and seeds|B|1|4|0|0|0|
65 pronu, 250 milk, 1x app, 15 seeds
Mix the ProNutro and milk until smooth.
Chop the apple and stir half in. Put the rest on top with the seeds.
=
beeftaco|🌮|Beef and bean tacos|S L|3|15|18|3|1|pan grater
400 mince, 1x kid, 6x wrap, 1x onion, 2x garlic, 2x tom, 100 let, 60 ched, 100 yog, 30 tpaste, 5 oil, 4 cumin, 4 papr, 2 salt
Chop the onion and garlic. Heat the oil in the pan and cook the onion until soft. {4}
Add the mince and break it up until there is no pink left. {6}
Stir in the garlic, cumin, paprika, salt and tomato paste for one minute. Add the drained beans and 100 ml water and simmer until thick. {6}
Chop the tomatoes, shred the lettuce and grate the cheese.
Warm the wraps in a dry pan, fill them and top with the salad, cheese and yoghurt.
=
chicktaco|🌮|Chicken tacos with crunchy slaw|S L|3|20|11|3|0|pan
450 chick, 6x wrap, 200 cab, 2x car, 1x avo, 120 yog, 1x lem, 12 oil, 4 papr, 3 cumin, 2 salt
Slice the cabbage and carrots very thinly. Mix with half the yoghurt, half the lemon juice and a pinch of salt.
Cut the chicken into strips and mix with the paprika, cumin and the rest of the salt.
Heat the oil in the pan and fry the chicken until browned and no longer pink inside. {9}
Mash the avocado with the rest of the lemon juice.
Warm the wraps, then fill with avocado, chicken and slaw. Top with the rest of the yoghurt.
=
burger|🍔|Homemade cheeseburgers with sweet potato wedges|S|4|20|32|1|0|oven dish pan grater
500 mince, 4x roll, 4x swe, 1x egg, 1x car, 1x onion, 80 ched, 1x tom, 80 let, 30 mayo, 60 yog, 20 oil, 3 papr, 3 salt, 1 pepr
Heat the oven to 200 °C. Cut the sweet potatoes into wedges, toss with the oil, paprika and a third of the salt, and roast. {30}
Grate the carrot and half the onion. Mix with the mince, egg, pepper and the rest of the salt, then shape 4 flat patties.
Fry the patties over medium-high heat until browned and cooked through with no pink inside, turning once. {10}
Put the cheese on the patties for the last minute so it melts.
Mix the mayonnaise and yoghurt. Build the burgers with the sauce, lettuce, tomato and the rest of the onion in rings.
=
snackcheese|🥪|Cheese, tomato and onion snackwich|S L|1|6|6|0|0|snack grater
4x bread, 60 ched, 1x tom, 0.25x onion, 8 butter, 0.3 pepr
Heat the snackwich maker. Grate the cheese and slice the tomato and onion thinly.
Butter the outside of the bread. Fill with the cheese, tomato, onion and pepper.
Toast until golden and melted. Let it stand for a minute, because the filling is very hot. {5}
=
snackmince|🥪|Cheesy mince and bean snackwiches|S L|2|10|18|2|0|snack pan grater
200 mince, 0.5x bbean, 1x onion, 1x car, 6x bread, 60 ched, 3 curry, 5 oil, 1 salt
Chop the onion and grate the carrot and cheese.
Heat the oil in the pan and cook the onion and carrot until soft. {4}
Add the mince and curry powder and cook until there is no pink left. {6}
Stir in the baked beans and salt and cook until thick, so the bread doesn't go soggy. {3}
Fill the bread with the mince and cheese and toast in the snackwich maker until golden. {5}
=
quesadilla|🧀|Chicken and bean quesadillas|S L|3|12|18|2|0|pan grater
300 chick, 1x kid, 6x wrap, 120 ched, 1x pep, 1x onion, 100 yog, 10 oil, 3 cumin, 3 papr, 1 salt
Cut the chicken into small cubes and slice the pepper and onion. Grate the cheese.
Heat the oil and fry the chicken, pepper and onion with the spices and salt until the chicken is no longer pink inside. {9}
Drain the beans, mash them roughly and stir them in.
Spread the filling over half of each wrap, add cheese and fold.
Toast in a dry pan until crisp, turning once. {5}
Cut into wedges and serve with the yoghurt.
=
pastabake|🧀|Cheesy chicken and tomato pasta bake|S L|4|15|40|3|1|pot pan oven dish grater sieve
400 chick, 300 pasta, 2x ttom, 150 spin, 1x onion, 3x garlic, 120 ched, 100 cott, 10 oil, 3 herb, 2 salt, 1 pepr
Heat the oven to 200 °C. Boil the pasta for two minutes less than the packet says, then drain. {8}
Chop the onion and garlic and cut the chicken into small cubes.
Heat the oil in the pan and cook the onion and chicken until the chicken is no longer pink. {9}
Add the garlic, herbs, tomatoes, salt and pepper and simmer. {8}
Stir in the spinach, cottage cheese and pasta. Tip into the oven dish and cover with the grated cheese.
Bake until golden and bubbling. {18}
=
butterchick|🍛|Lighter butter chicken|S L|4|15|28|3|1|pot pan
550 thigh, 200 yog, 1x ttom, 50 tpaste, 1x onion, 4x garlic, 20 ging, 25 butter, 10 curry, 4 papr, 3 cumin, 3 salt, 10 honey, 260 rice, 250 peas
Cut the chicken into bite-size pieces. Mix with half the yoghurt, half the curry powder and half the salt.
Cook the rice in 520 ml water with the lid on, over low heat. {12}
Chop the onion, garlic and ginger. Melt the butter in the pan and cook the onion until golden. {7}
Add the garlic, ginger, paprika, cumin and the rest of the curry powder for one minute, then the chicken. Stir until the outside is no longer pink. {5}
Add the tomatoes, tomato paste, honey and the rest of the salt and simmer until the chicken is cooked through. {14}
Stir in the peas until hot, take the pan off the heat and stir in the rest of the yoghurt. Serve with the rice.
=
currymince|🍛|Mild curry mince with rice|S L|4|12|32|3|1|pot pan
500 mince, 3x pot, 250 mixveg, 1x onion, 2x garlic, 15 ging, 1x ttom, 10 oil, 10 curry, 2 cumin, 4 stock, 2 salt, 220 rice
Chop the onion, garlic and ginger. Peel the potatoes and cut them into small cubes.
Heat the oil in the pan and cook the onion until soft. {5}
Add the mince and break it up until there is no pink left. {7}
Stir in the garlic, ginger, curry powder and cumin for one minute.
Add the potatoes, tomatoes, stock cube, salt and 250 ml water. Cover and simmer until the potatoes are soft. {17}
Meanwhile, cook the rice in 440 ml water with the lid on, over low heat. {12}
Stir in the frozen vegetables for the last few minutes and serve with the rice. {4}
=
tacolunch|🌯|Cold taco wraps|L|2|12|10|2|0|pan grater
250 mince, 4x wrap, 60 ched, 1x tom, 60 let, 80 yog, 0.5x onion, 20 tpaste, 5 oil, 3 cumin, 3 papr, 1 salt
Chop the onion. Heat the oil and cook the onion and mince until there is no pink left. {8}
Stir in the tomato paste, cumin, paprika, salt and a splash of water and cook until dry. {2}
Cool the mince completely before you pack it. Chop the tomato, shred the lettuce and grate the cheese.
Spread yoghurt on the wraps, fill and roll them up tightly.
=
chickpastasalad|🥗|Chicken and cheese pasta salad|L|3|15|13|2|0|pot pan sieve
300 chick, 200 pasta, 90 ched, 1x cuc, 2x tom, 1x car, 120 yog, 30 mayo, 0.5x lem, 8 oil, 1 herb, 2 salt, 1 pepr
Boil the pasta until just soft, then drain and rinse under cold water. {10}
Cut the chicken into small cubes and fry in the oil with half the salt until no longer pink inside. Let it cool. {9}
Cut the cheese, cucumber and tomatoes into cubes and the carrot into thin strips.
Mix the yoghurt, mayonnaise, lemon juice, herbs, pepper and the rest of the salt.
Toss everything together and keep it in the fridge until you leave.
=
cheesesand|🥪|Egg, cheese and salad sandwiches|L|2|8|9|1|0|pot grater
4x egg, 6x bread, 60 ched, 40 let, 1x tom, 30 mayo, 0.5 salt, 0.3 pepr
Boil the eggs, then cool them under cold water and peel them. {9}
Mash the eggs with the mayonnaise, salt and pepper.
Fill the bread with egg, grated cheese, lettuce and tomato. Pack the tomato separately if you'll eat much later.
`;
const MEAL_CODE = {B:'Breakfast', L:'Lunch', S:'Supper', N:'Snacks'};
const RECIPES = Object.fromEntries(RECIPE_TEXT.trim().split(/\n=\n/).map(b => {
  const [h, ing, ...steps] = b.trim().split('\n'), [id, icon, name, meals, por, prep, cook, keep, fr, tools] = h.split('|');
  return [id, {id, icon, name, meals:meals.split(' ').map(m => MEAL_CODE[m]), portions:+por, prep:+prep, cook:+cook, keep:+keep, freeze:fr === '1', tools:tools ? tools.split(' ') : [], steps,
    ing:ing.split(', ').map(x => { const m = x.match(/^([\d.]+)(x?) (\w+)$/); return [m[3], m[2] ? m[1]*ING[m[3]].gu : m[1]*(ING[m[3]].unit === 'ml' ? ING[m[3]].gu : 1)]; })}];
}));
// Lunches that are good cold, and richer meals that count as a treat.
for (const id of 'chickwrap tunapasta couscousbox chickmayo hummuswrap muffins frittata cpeawrap peanutnoodle pbtoast tacolunch chickpastasalad cheesesand'.split(' ')) RECIPES[id].cold = true;
if (!RECIPES.pbtoast.meals.includes('Lunch')) RECIPES.pbtoast.meals.push('Lunch');
for (const id of 'burger pastabake snackmince'.split(' ')) RECIPES[id].treat = true;
