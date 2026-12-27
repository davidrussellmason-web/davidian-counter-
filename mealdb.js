// Online recipes from TheMealDB (https://www.themealdb.com). Turns its free-text amounts into grams so recipes can be planned, shopped for and counted.
'use strict';
const MDB = 'https://www.themealdb.com/api/json/v1/1/';
// names | food (kitchen key, or USDA number) | grams each | grams per cup | place
const MD_TEXT = `
onion,onions,red onions,red onion,chopped onion,white onion|onion|110|160
garlic,garlic clove,minced garlic,garlic cloves|garlic|3|136
garlic bulb|garlic|30|136
ginger,ginger paste,fresh ginger|ging|15|96
salt,sea salt,kosher salt,coarse salt,celery salt,onion salt|salt|1|290
pepper,black pepper,ground black pepper,peppercorns,whole black peppercorns,szechuan peppercorns,sichuan pepper,white pepper|pepr|.3|110
butter,unsalted butter,melted butter,salted butter,chilled butter|butter|15|227
vegetable oil,oil,sunflower oil,rapeseed oil,canola oil,peanut oil,ground nut oil,high heat cooking oil,corn oil|oil|14|218
olive oil,extra virgin olive oil,truffle oil|04053|14|216|Cupboard
sesame seed oil,sesame oil|04058|5|218|Cupboard
coconut oil|04047|14|218|Cupboard
goose fat,lard,lamb fat,suet|04002|15|205|Fridge
shortening,vegetable shortening|04615|15|205|Cupboard
sugar,caster sugar,granulated sugar,golden caster sugar,ground sugar,vanilla sugar,sugar syrup|19335|4|200|Cupboard
brown sugar,muscovado sugar,demerara sugar,dark brown soft sugar,light brown soft sugar,palm sugar,coco sugar,dark brown sugar,dark soft brown sugar|19334|5|213|Cupboard
icing sugar,powdered sugar|19336|8|120|Cupboard
honey,clear honey|honey|20|339
golden syrup,black treacle,molasses,date molasses,pomegranate molasses,dutch stroop|19304|20|337|Cupboard
maple syrup|19353|20|322|Cupboard
milk,whole milk,semi-skimmed milk|milk|15|244
double cream,heavy cream,whipping cream,cream,clotted cream|01053|15|238|Fridge
single cream|01050|15|240|Fridge
sour cream,creme fraiche,full fat sour cream,fromage frais,sweet quark|01056|15|230|Fridge
yogurt,yoghurt,natural yoghurt,full fat yogurt,strained yoghurt,plain yogurt|yog|125|245
greek yogurt,greek yoghurt|01293|125|245|Fridge
condensed milk,sweetened condensed milk,dulce de leche,caramel,caramel sauce|01095|397|306|Cupboard
evaporated milk|01153|354|252|Cupboard
egg,eggs,free-range egg,free-range eggs,egg wash,flax eggs|egg|50|243
egg yolks,egg yolk|01125|17|243|Fridge
egg white,egg whites|01124|33|243|Fridge
cheese,cheddar cheese,mature cheddar,liquid cheese|ched|28|113
parmesan,parmesan cheese,pecorino,parmigiano-reggiano,manchego|01032|10|100|Fridge
mozzarella,mozzarella balls|01026|125|112|Fridge
feta,cubed feta cheese|feta|200|150
cream cheese,mascarpone|01017|30|232|Fridge
ricotta|01036|250|246|Fridge
cottage cheese|cott|250|226
gruyere,gruyère,gruyere cheese,emmentaler cheese,swiss cheese|01023|28|108|Fridge
monterey jack cheese,shredded monterey jack cheese|01025|28|113|Fridge
goats cheese|01159|100|150|Fridge
brie|01006|28|144|Fridge
stilton cheese,blue cheese|01004|28|135|Fridge
flour,plain flour,all purpose flour,white flour,wheat flour|flour|8|125
self-raising flour|20082|8|125|Cupboard
strong white bread flour,bread flour,strong white flour,strong wholemeal flour|20083|8|130|Cupboard
cornstarch,corn flour,starch,potato starch,tapioca,rice flour,custard powder|20027|8|128|Cupboard
semolina,semolina flour|20066|10|167|Cupboard
cornmeal,white cornmeal,grits,fine yellow cornmeal|pap|10|157
breadcrumbs,stale bread|18079|7|108|Cupboard
baking powder|bakp|5|221
bicarbonate of soda,baking soda|18372|5|221|Basics
yeast,instant yeast,fast action yeast|18375|7|150|Basics
vanilla extract,vanilla,vanilla pod,vanilla bean paste,almond extract,almond essence|02050|4|208|Basics
cocoa powder,cocoa,unsweetened cocoa,cacao|19165|5|86|Cupboard
dark chocolate,plain chocolate|19904|20|170|Cupboard
chocolate chips,dark chocolate chips|19080|20|170|Cupboard
milk chocolate,white chocolate,white chocolate chips|19120|20|170|Cupboard
desiccated coconut,coconut flakes,shredded coconut,coconut|12108|80|80|Cupboard
coconut milk,unsweetened coconut milk|coco|400|226
coconut cream|12115|200|240|Cupboard
almonds,flaked almonds|12061|1.2|120|Cupboard
ground almonds,almond flour|12061|10|96|Cupboard
walnuts,ground walnuts|12155|4|100|Cupboard
pecan nuts|12142|2|100|Cupboard
cashew nuts,cashews|12087|1.5|130|Cupboard
pine nuts|12147|10|135|Cupboard
pistachio,ground pistachios,unsalted pistachio|12151|1|123|Cupboard
hazlenuts,shelled hazelnuts|12120|1.5|130|Cupboard
peanuts,roasted peanut,unsalted peanuts|nuts|30|146
sesame seed,sesame seeds|12023|9|144|Cupboard
tahini,tahini paste|12166|15|240|Cupboard
peanut butter|pb|16|258
raisins,sultanas,currants,light raisins,dried fruit,mixed peel,dried cranberries,fruit mix|rais|30|145
dried apricots|09032|7|130|Cupboard
prunes|09291|9.5|174|Cupboard
pitted dates,stoned dates,medjool dates,dates|09087|15|147|Cupboard
figs|09089|50|150|Fruit
potatoes,potato,floury potatoes,russet potato,red potatoes,charlotte potatoes|pot|170|150
new potatoes,small potatoes,baby new potatoes,jersey royal potatoes|pot|50|150
sweet potatoes,sweet potato|swe|150|133
carrots,carrot|car|61|128
tomato,tomatoes,vine tomatoes,beef tomatoes|tom|123|180
plum tomatoes,baby plum tomatoes|tom|62|180
cherry tomatoes,grape tomatoes|tom|17|149
chopped tomatoes,tinned tomatos,canned tomatoes,diced tomatoes|ttom|400|240
tomato puree,tomato purée|tpaste|15|262
passata,tomato sauce,enchilada sauce|11549|400|245|Cupboard
tomato ketchup|11935|17|240|Cupboard
red pepper,green pepper,yellow pepper,mixed peppers,sweet red peppers,romano pepper,roasted pepper|pep|119|149
red chilli,chilli,birds-eye chillies,scotch bonnet,red chillies,dried red chillies,habanero pepper|11819|15|150|Vegetables
green chilli,padron peppers|11670|15|150|Vegetables
jalapeno|11979|14|90|Vegetables
spring onions,scallions,chives,chopped chive|11291|15|100|Vegetables
shallots,challots|11677|25|160|Vegetables
leek|11246|89|89|Vegetables
celery|11143|40|101|Vegetables
celeriac|11141|500|156|Vegetables
cucumber|cuc|300|104
cabbage,white cabbage,savoy cabbage,hispi (sweetheart) cabbage|cab|900|89
red cabbage|11112|840|89|Vegetables
napa cabbage,chinese cabbage,chinese leaf|11119|840|76|Vegetables
pak choi,bok choi,baby pak koi|11116|150|70|Vegetables
aubergine,egg plants,eggplant,baby aubergine|11209|400|82|Vegetables
courgettes,zucchini,courgette|marrow|196|124
mushrooms,chestnut mushroom,shiitake mushrooms,oyster mushrooms,wild mushrooms,wood ear mushrooms|mush|18|70
spinach|spin|30|30
kale|11233|60|67|Vegetables
rocket|11959|20|20|Vegetables
lettuce,iceberg lettuce,little gem lettuce,baby lettuce leaves|let|250|47
broccoli,chinese broccoli,purple sprouting broccoli|broc|300|91
cauliflower|11135|600|107|Vegetables
green beans,runner beans,chinese long beans|11052|6|100|Vegetables
peas,frozen peas,petit pois,sugar snap peas,snow peas|peas|100|134
sweetcorn,creamed corn|11172|150|164|Cupboard
corn on the cob|11167|125|145|Vegetables
beetroot,beets,cooked beetroot|11080|82|136|Vegetables
swede|11435|400|140|Vegetables
turnips|11564|122|130|Vegetables
parsnips|11298|120|133|Vegetables
radish,daikon radish|11429|10|116|Vegetables
fennel,fennel bulb|11957|234|87|Vegetables
asparagus,white asparagus|11011|16|134|Vegetables
bean sprouts,mung bean sprouts|11043|90|104|Vegetables
butternut squash,squash|but|800|140
avocado|avo|150|150
plantain|09277|179|148|Fruit
vegetables,stir-fry vegetables,raw vegetables|mixveg|300|140
banana,bananas|ban|118|150
apples,braeburn apples,cooking apples,apple|app|182|125
bramley apples|app|250|125
pears,pear|09252|178|140|Fruit
orange|09200|131|180|Fruit
orange juice|09206|248|248|Fruit
lemon,lemons,unwaxed lemon|lem|58|212
lemon juice|09152|45|244|Fruit
lime,limes,unwaxed lime|09159|67|200|Fruit
lime juice|09160|30|242|Fruit
mango|09176|336|165|Fruit
pineapple chunks,pineapple|09266|500|165|Fruit
apricot,peaches|09236|100|154|Fruit
strawberries|09316|12|152|Fruit
raspberries|09302|2|123|Fruit
blackberries|09042|3|144|Fruit
blueberries,frozen mixed berries,saskatoon berries|berry|2|148
rhubarb|09307|51|122|Vegetables
cherry,glace cherry|09070|8|138|Fruit
rice,basmati rice,jasmine rice,paella rice,brown rice,sushi rice,dessert rice,glutinous rice|rice|75|185
spaghetti,macaroni,linguine pasta,fettuccine,penne rigate,farfalle,rigatoni,bowtie pasta,vermicelli pasta,paccheri pasta,pasta|pasta|80|105
lasagne sheets|pasta|18|105
noodles,egg noodles,udon noodles|20109|75|75|Cupboard
rice noodles,rice stick noodles,vermicelli rice noodles,flat rice noodles,brown rice noodle,rice vermicelli|20133|75|100|Cupboard
couscous|cous|60|173
bulgur wheat,freekeh|20012|60|140|Cupboard
quinoa|20035|60|170|Cupboard
oats,porridge oats,rolled oats,oatmeal,ground oats|oats|40|81
lentils,brown lentils|lent|50|192
chickpeas,can of chickpeas|cpea|240|164
kidney beans|kid|400|177
black beans|16018|240|172|Cupboard
cannellini beans,butter beans,haricot beans,great northern beans,borlotti beans,lima beans,canned beans,broad beans|16051|240|179|Cupboard
dried white beans,dried white navy beans,soya bean,black eyed peas,yellow split peas|16049|100|202|Cupboard
baked beans|bbean|410|254
bread,white bread,wholegrain bread,toast,cuban bread|bread|32|45
baguette,ciabatta,crusty bread|18029|250|40|Cupboard
bread rolls,sesame seed burger buns,bun,english muffins|18350|55|40|Cupboard
pita bread,naan bread|18041|60|40|Cupboard
tortillas,flour tortilla,corn tortillas|wrap|49|49
puff pastry|18337|320|150|Freezer
shortcrust pastry,ready rolled shortcrust pastry|18945|320|150|Freezer
filo pastry,phyllo dough|18338|270|150|Freezer
digestive biscuits,graham cracker crumbs,maria cookies|18173|15|84|Cupboard
tofu,silken tofu,marinated tofu,tempeh|16426|280|250|Fridge
beef,beef brisket,beef shin,feather blade beef,chuck roast,mixed beef cuts,lean minced steak|23093|150|150|Fridge
sirloin steak,beef fillet,flank steak,beef flank steak,beef tenderloin,sirloin steak tips,fillet of steak,skirty steak,steak|13929|220|150|Fridge
ground beef,minced beef,lean minced beef|mince|100|226
oxtail,veal,hind shank|17088|250|150|Fridge
lamb mince,ground lamb|17224|100|226|Fridge
lamb,lamb leg,lamb shoulder,lamb loin chops,lamb shanks,goat meat|17011|200|150|Fridge
ground pork,minced pork|10219|100|226|Fridge
pork,pork shoulder,pork shoulder steaks,pork tenderloin|10070|200|150|Fridge
pork chops,pork back ribs|10020|180|150|Fridge
pork belly slices,pork belly|10005|100|150|Fridge
bacon,streaky bacon,bacon lardon|10123|28|120|Fridge
ham,smoked ham,deli ham,parma ham,prosciutto,serrano ham,jamón ibérico|07029|28|140|Fridge
sausages,italian fennel sausages,german sausages,black pudding,kielbasa,kabanos sausages|07945|75|140|Fridge
chorizo|07019|60|140|Fridge
chicken breast,chicken breasts|chick|170|140
chicken thighs|thigh|100|140
chicken|05006|900|140|Fridge
chicken legs|05075|230|140|Fridge
chicken drumsticks|05066|75|140|Fridge
chicken wings|05100|50|140|Fridge
chicken liver|05027|40|140|Fridge
turkey mince,turkey|05006|100|140|Fridge
duck legs,duck|05139|200|140|Fridge
prawns,king prawns,raw king prawns,shrimp,tiger prawns,raw tiger prawns,raw frozen prawns,jumbo shrimp,frozen seafood mix|15149|12|145|Freezer
salmon,trout,rainbow trout,hot smoked flaked salmon,smoked salmon|15236|130|150|Fridge
white fish,cod,fish fillet,white fish fillets,monkfish,salt cod,codfish bulljaw|15015|130|150|Fridge
hake|hake|130|150
haddock,smoked haddock|15033|130|150|Fridge
sea bass fillets,barramundi|15091|130|150|Fridge
red snapper|15101|170|150|Fridge
mackerel|15046|110|150|Fridge
squid,baby squid|15175|100|150|Freezer
mussels|15164|4|150|Fridge
clams|15157|4|150|Fridge
tuna|tuna|120|154
pilchards|pilch|60|150
anchovy fillet,anchovies|15002|4|100|Cupboard
black olives,green olives,pitted black olives,olives|09193|4|135|Cupboard
capers|02054|1|120|Cupboard
dill pickles,pickles|11937|65|143|Cupboard
sauerkraut,white sauerkraut|11439|100|142|Cupboard
jam,raspberry jam,apricot jam,plum jam,blackcurrant jam|19297|20|320|Cupboard
ice cream|19095|66|132|Freezer
hummus|hum|60|246
mayonnaise|mayo|14|220
mustard,dijon mustard,english mustard,wholegrain mustard,mustard powder|02046|5|249|Basics
soy sauce,dark soy sauce|soy|16|255
fish sauce,thai fish sauce|06179|18|288|Basics
oyster sauce|06176|18|288|Basics
hoisin sauce|06175|16|256|Basics
worcestershire sauce|06971|17|275|Basics
hotsauce,tabasco sauce,tobasco sauce,sriracha,chilli sauce,sweet chilli sauce,gochujang,harissa spice,harissa|06168|5|240|Basics
vinegar,red wine vinegar,white wine vinegar,rice vinegar,apple cider vinegar,cider vinegar,balsamic vinegar,sherry vinegar,white vinegar,malt vinegar,seasoned rice vinegar|vin|15|239
white wine,dry white wine,rice wine,sake,mirin,cooking wine,shaoxing wine|14106|15|235|Cupboard
red wine|14096|15|235|Cupboard
dry sherry,sherry,sweet sherry|14536|15|236|Cupboard
brandy,dark rum,grand marnier|14037|14|222|Cupboard
beer,dark beer,stout,cider|14003|330|240|Cupboard
chicken stock,beef stock,vegetable stock,fish stock,lamb stock,hot beef stock,seafood stock,shrimp stock,unsalted beef stock|stock|4|2.4
chicken stock cube,vegetable stock cube,beef stock cubes,bouillon cubes,chicken bouillon powder|stock|4|110
paprika,smoked paprika,sweet smoked paprika,smoky paprika,hot smoked paprika|papr|1|109
cumin,ground cumin,cumin seeds|cumin|1|96
curry powder,jamaican curry powder|curry|5|110
cinnamon,ground cinnamon,cinnamon stick|cinn|3|125
oregano,dried oregano,italian seasoning|herb|1|45
bay leaf,bay leaves|02004|.6|30|Basics
parsley,freshly chopped parsley,chopped parsley|11297|4|60|Vegetables
coriander,cilantro,coriander leaves,cilantro leaves|11165|4|16|Vegetables
basil,basil leaves,fresh basil|02044|3|24|Vegetables
mint,dried mint|02065|3|30|Vegetables
dill,dried dill|02045|2|9|Vegetables
turmeric,ground turmeric,turmeric powder|02043|1|150|Basics
chilli powder,chili powder,cayenne pepper,chilli flakes,red pepper flakes,red chilli flakes,hot chilli powder,red chilli powder,pul biber|02009|1|128|Basics
nutmeg,ground nutmeg,allspice,ground allspice,cloves,ground clove,cardamom,ground cardomom,star anise,mixed spice,saffron,caraway seed,fennel seeds,coriander seeds,ground coriander,garlic powder,ground ginger,all-purpose seasoning,seasoning,sazon,cajun,jerk,chinese five spice powder,five spice powder,mustard seeds,poppy seeds,fajita seasoning|02001|1|100|Basics
lemon zest,orange zest|09156|6|96|Fruit
gelatine leafs,unflavoured gelatin|19177|2|150|Cupboard
galangal,galangal paste|11216|15|96|Vegetables
ghee|01003|15|218|Cupboard
vegan butter|04611|15|227|Fridge
soya milk,almond milk,vegetable millk|16120|15|243|Fridge
buttermilk,sour milk|01088|15|245|Fridge
queso fresco,farmers cheese,paneer|01019|200|150|Fridge
gouda cheese,shredded mexican cheese,colby jack cheese|01022|28|113|Fridge
callaloo|11457|30|30|Vegetables
toor dal,green red lentils,french lentils|16069|50|192|Cupboard
pinto beans|16029|400|177|Cupboard
refried beans|16018|400|240|Cupboard
pumpkin,pumpkin puree,zapallo squash|11422|800|140|Vegetables
garam masala,biryani masala,madras paste,thai red curry paste,red curry paste,thai green curry paste,panang curry paste,massaman curry paste|02015|5|110|Basics
marjoram,thyme,rosemary,sage,fresh thyme,summer savoury,tarragon leaves|02027|1|45|Basics
sardines|15088|60|150|Cupboard
rye bread|18060|32|45|Cupboard
water,cold water,warm water,boiling water,ice cubes,soda water|-|0|240`;
const MD = {}, MD_DEFS = {};
for (const l of MD_TEXT.trim().split('\n')) {
  const [names, t, each, cup, place] = l.split('|'), spice = place === 'Basics';
  for (const n of names.split(',')) { // every USDA-matched name keeps its own name, so the shopping list says what the recipe says
    let key = t; if (/^\d/.test(t)) { key = 'm' + n.replace(/[^a-z]+/g, ''); MD_DEFS[key] = {key, icon: spice ? '🧂' : icon(n) === '🍽️' ? {Fridge:'🧀', Vegetables:'🌿', Fruit:'🍑', Freezer:'🧊', Cupboard:'🥫'}[place] : icon(n), name:n, place, food:'u'+t, unit:'g', gu:1, quick:[50,100,250,500], pack: spice ? 'jar' : '', packG:0, days:{Fridge:3, Vegetables:6, Fruit:6, Freezer:90, Cupboard:180, Basics:365}[place], basic:spice, loose:true}; }
    MD[n] = {key, each:+each, cup:+cup};
  }
}
MD_DEFS.moliveoil.icon = MD_DEFS.mextravirginoliveoil.icon = '🫒';
// "Freshly chopped flat-leaf parsley" -> parsley. Longest known name wins.
const MD_NAMES = Object.keys(MD).sort((a, b) => b.length - a.length);
function mdFind(name) {
  const n = name.toLowerCase().trim(); if (MD[n]) return MD[n]; if (MD[n.replace(/e?s$/, '')]) return MD[n.replace(/e?s$/, '')];
  const hit = MD_NAMES.find(k => k.length > 3 && new RegExp('(^|[^a-z])' + k.replace(/[()]/g, '\\$&') + '([^a-z]|$)').test(n) && n.endsWith(k)); return hit ? MD[hit] : null;
}

// ----- "1 1/2 cups", "2 x 400g tins", "Juice of 1" -> grams -----
const GLYPH = {'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125,'⅜':.375,'⅝':.625,'⅞':.875};
const UNIT = [['kg',/^(kgs?|kilo(gram)?s?)\b/],['g',/^(g|gr|grams?|gms?)\b/],['ml',/^(ml|millilit(er|re)s?)\b/],['l',/^(l|lit(er|re)s?)\b/],['lb',/^(lbs?|pounds?)\b/],['oz',/^(oz|ounces?)\b/],['tbsp',/^(tbsps?|tbs|tblsp|tbls|tbl|tablespoons?)\b/],['tsp',/^(tsps?|teaspoons?)\b/],['cup',/^cups?\b/],['quart',/^(quarts?|qt)\b/],['pint',/^pints?\b/],['cl',/^cl\b/]];
const WEIGHT = {kg:1000, g:1, lb:454, oz:28.35}, SPOON = {cup:1, tbsp:1/16, tsp:1/48, ml:1/240, l:1000/240, quart:946/240, pint:473/240, cl:10/240};
function mdNumber(s) { // leading amount, "2-3" gives the middle
  s = s.replace(/[–—]/g, '-').replace(/⁄/g, '/').replace(/(\d)\s*-?\s*([½¼¾⅓⅔⅛⅜⅝⅞])/g, (_, a, b) => String(+a + GLYPH[b])).replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g, c => String(GLYPH[c])).replace(/(\d+)(?:\s+and\s+|\s+|-)(\d+)\/(\d+)/g, (_, a, b, c) => String(+a + b/c)).replace(/(\d+)\/(\d+)/g, (_, b, c) => +c ? String(b/c) : b).replace(/(\d),(\d)/g, '$1.$2').trim();
  const m = s.match(/^(\d*\.?\d+)(?:\s*-\s*(\d*\.?\d+))?\s*/); if (!m) { const w = s.match(/^(half|one|two|three|four|a)\b\s*/i); return w ? {v:{half:.5, one:1, a:1, two:2, three:3, four:4}[w[1].toLowerCase()], rest:s.slice(w[0].length)} : {v:null, rest:s}; }
  return {v: m[2] && +m[2] > +m[1] ? (+m[1] + +m[2])/2 : +m[1], rest:s.slice(m[0].length)};
}
function mdGrams(measure, info) { // {g, sure}
  const raw = (measure || '').toLowerCase().trim(), {each, cup} = info; if (!raw) return {g:0, sure:false};
  const conv = (v, rest) => { for (const [u, re] of UNIT) if (re.test(rest)) return WEIGHT[u] ? v*WEIGHT[u] : v*SPOON[u]*cup; return null; };
  if (/fry/.test(raw) && !/\d/.test(raw)) return {g:15, sure:false, fry:true};
  if (/juice/.test(raw)) { const n = raw.match(/(\d+|half|one|two)/), k = n ? {half:.5, one:1, two:2}[n[1]] ?? +n[1] : 1; return {g:k*each*.75, sure:true}; }
  if (/zest/.test(raw)) return {g:3, sure:true};
  const sized = raw.match(/^(\d+)\s*[–-]\s*(\d+)-?\s*(?:ounce|oz)\s*(?:can|jar|tin)/); if (sized) return {g:sized[1]*sized[2]*28.35, sure:true};
  const par = raw.match(/\(\s*(?:about\s*)?([\d.,½¼¾]+)\s*(g|grams?|kg|ml|milliliters?|oz)\b/), lead = mdNumber(raw);
  if (par && !/x\s*$/.test(raw.slice(0, par.index))) { const p = mdNumber(par[1]).v, many = /(tins?|cans?|packs?|packets?|jars?)\b/.test(raw) && lead.v ? lead.v : 1; return {g:conv(p, par[2])*many, sure:true}; }
  const x = lead.v != null && lead.rest.match(/^x\s*(.*)$/); if (x) { const i = mdNumber(x[1]), c = conv(i.v ?? 1, i.rest); if (c != null && i.v) return {g:lead.v*c, sure:true}; }
  const two = lead.v != null && lead.rest.match(/^-?\s*(\d+)\s*-?(g|ml|oz|ounce)\b/); if (two) return {g:lead.v*conv(+two[1], two[2]), sure:true};
  if (lead.v != null) {
    const v = lead.v, r = lead.rest.replace(/^-?\s*/, ''), c = conv(v, r); if (c != null) return {g:c, sure:true, fry:/fry/.test(r)};
    if (/^(pinch|pinches)/.test(r)) return {g:.4*v, sure:true}; if (/^dash|^drops?|^sprink/.test(r)) return {g:.6*v, sure:true}; if (/^splash|^shots?/.test(r)) return {g:(r[1] === 'h' ? 30 : 10)*v, sure:false};
    if (/^(large |small )?(knob|inch|cm|thumb|piece|part)/.test(r)) return {g:(/^cm/.test(r) ? 5 : 15)*v, sure:false};
    if (/sprigs?/.test(r)) return {g:1*v, sure:true}; if (/^(large |big )?(bunch|small bunch)/.test(r)) return {g:(/^m(springonions|scallions|chives)$/.test(info.key) ? 100 : 30)*v, sure:false}; if (/handful/.test(r)) return {g:Math.min(30, cup/2)*v, sure:false};
    if (/^(\w+ )?(slices?|rashers?|strips?)/.test(r)) return {g:(each > 60 ? 30 : each)*v, sure:each <= 60}; if (/^(leaf|leaves)/.test(r)) return {g:Math.min(each, 1)*v, sure:true};
    if (/^(tins?|cans?)/.test(r)) return {g:(each >= 200 ? each : 240)*v, sure:each >= 200}; if (/^(packets?|packs?|bags?|tubs?|jars?|pots?|bottles?)/.test(r)) return {g:(each >= 100 ? each : 200)*v, sure:false};
    if (/^(bulb|head)/.test(r) && info.key === 'garlic') return {g:30*v, sure:true}; if (/^sticks?/.test(r) && info.key === 'butter') return {g:113*v, sure:true}; if (/^florets?/.test(r)) return {g:12*v, sure:true};
    const size = /\blarge|^big/.test(r) ? 1.3 : /\bsmall|baby/.test(r) ? .7 : 1; return {g:v*each*size, sure:each > 0};
  }
  if (/pinch|dash|sprink|spink|dust|grating|taste|season|as required/.test(raw)) return {g:info.key === 'salt' ? 1 : .4, sure:true};
  if (/handful|small pack|bunch/.test(raw)) return {g:Math.min(30, Math.max(8, cup/2)), sure:false}; if (/sprig/.test(raw)) return {g:2, sure:true}; if (/^(can|tin)\b/.test(raw)) return {g:each >= 200 ? each : 240, sure:false};
  if (/knob|splash|drizzle|brush|greas|glaze|piece|thumb/.test(raw)) return {g:10, sure:false}; if (/garnish|serve|top/.test(raw)) return {g:Math.min(each, 15), sure:false};
  if (each >= 40 || /chopped|sliced|diced|beaten|ground|minced|crushed|melted|steamed|boiled|grated|shaved|leaves/.test(raw)) return {g:Math.min(each, 120), sure:false};
  return {g:0, sure:false};
}

// ----- One online recipe -> the app's own format -----
const MD_MEAL = {Breakfast:['Breakfast'], Dessert:['Snacks'], Starter:['Snacks','Lunch'], Side:['Lunch','Supper'], Pasta:['Supper','Lunch'], Vegetarian:['Supper','Lunch'], Vegan:['Supper','Lunch']};
const MD_TOOL = [['oven',/\boven\b|\bbake\b|\broast/i],['dish',/baking (tray|sheet|dish|tin)|roasting tin|casserole|ovenproof|cake tin/i],['pan',/frying pan|skillet|\bfry\b|\bwok\b|\bsaut/i],['pot',/saucepan|\bpot\b|\bboil|\bsimmer|large pan/i],['grater',/\bgrate/i],['blender',/blender|food processor|\bblitz|\bpur[eé]e /i],['sieve',/colander|\bsieve|\bdrain\b|\bsift/i],['masher',/\bmash\b/i]];
function mdSteps(t) {
  let s = (t || '').replace(/\r/g, '').split('\n').map(x => x.replace(/^\s*(step\s*\d+\s*[:.\-]?|\d+\s*[.)]\s*|[•▢*\-]\s*)/i, '').replace(/\/\/$/, '').trim()).filter(x => x.length > 3 && !/^\d+$/.test(x));
  s = s.flatMap(x => { if (x.length < 340) return [x]; const p = x.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [x], out = []; let b = ''; for (const q of p) { if (b && (b + q).length > 230) { out.push(b.trim()); b = ''; } b += q; } if (b.trim()) out.push(b.trim()); return out; });
  return s.map(x => { const m = x.match(/(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s*(min|hour|hr)/i), h = m && !/min/i.test(m[2]); const n = m ? +m[1]*(h ? 60 : 1) : 0; return n > 0 && n <= 240 && !/\{\d+\}/.test(x) ? `${x} {${n}}` : x.replace(/\{\d+\}/g, ''); });
}
function fromMeal(m) {
  const raw = [], sum = {}, defs = {};
  for (let i = 1; i <= 20; i++) {
    const n = (m['strIngredient' + i] || '').trim(), me = (m['strMeasure' + i] || '').trim(); if (!n) continue;
    const info = mdFind(n), r = {n, m:me, k:info ? info.key : null, g:0, sure:true};
    if (info && info.key !== '-') { const a = mdGrams(me, info); r.g = Math.round(a.g*10)/10; r.sure = a.sure; if (info.key === 'oil' && (a.fry || r.g > 150)) { r.fry = true; r.g = Math.min(r.g || 40, 40); r.sure = false; } if (ING[r.k]?.basic || r.g > 0) sum[r.k] = 1; }
    raw.push(r);
  }
  const steps = mdSteps(m.strInstructions), txt = steps.join(' '), mt = [...txt.matchAll(/\{(\d+)\}/g)].reduce((a, x) => a + +x[1], 0), sv = (m.strInstructions || '').match(/(?:serves?|servings?:?|makes)\s*(\d{1,2})\b/i);
  const r = {id:'tm' + m.idMeal, name:m.strMeal, icon:icon(m.strMeal), meals:MD_MEAL[m.strCategory] || ['Supper','Lunch'], cat:m.strCategory, from:m.strCountry || m.strArea || '', img:/^https:\/\/www\.themealdb\.com\//.test(m.strMealThumb || '') ? m.strMealThumb : '', link:/^https?:\/\//.test(m.strSource || '') ? m.strSource : '', portions:4, prep:Math.min(30, 5 + raw.length), cook:Math.min(240, mt), keep:/Seafood/.test(m.strCategory) ? 1 : 2, freeze:false, tools:MD_TOOL.filter(x => x[1].test(txt)).map(x => x[0]), steps, raw, online:true};
  mdApply(r); if (sv) { r.portions = +sv[1]; r.said = true; } else { const k = recipeN({...r, id:'?' + Math.random(), portions:1}).kcal || 0, t = m.strCategory === 'Dessert' ? 380 : /Side|Starter/.test(m.strCategory) ? 300 : 620; r.portions = Math.max(1, Math.min(12, Math.round(k/t))); }
  return r;
}
// Rebuild the ingredient list after the person fixes a line.
function mdApply(r) {
  const s = new Map(); r.defs = {}; for (const x of r.raw) { if (!x.k || x.k === '-' || !(x.g > 0)) continue; s.set(x.k, (s.get(x.k) || 0) + x.g); const d = x.def || MD_DEFS[x.k]; if (d) { r.defs[x.k] = d; ING[x.k] = d; } }
  r.ing = [...s]; r.t = Date.now() + Math.random(); return r;
}
const regDefs = () => { for (const r of Object.values(S.recipes)) for (const [k, d] of Object.entries(r.defs || {})) ING[k] ||= d; };

// ----- Screens -----
const mdNames = m => Array.from({length:20}, (_, i) => (m['strIngredient' + (i+1)] || '').trim()).filter(Boolean);
const mdCache = new Map(), mdMeals = {};
async function mdGet(path) { if (mdCache.has(path)) return mdCache.get(path); const j = await getJSON(MDB + path, 12000), l = Array.isArray(j.meals) ? j.meals : []; if (path !== 'random.php') mdCache.set(path, l); return l; }
const mdOff = '<p class="note">You\'re offline. Saved and built-in recipes still work.</p>';
function mdLayer() {
  return {kind:'mdb', title:'Find recipes online', q:'', by:'name', list:null, state:'',
    view() { const have = Object.keys(S.pantry).filter(k => MD_ASK[k] && ingOK(k)).slice(0, 8); return `<input type="search" id="mq" aria-label="Search recipes" autocomplete="off" placeholder="${this.by === 'name' ? 'Dish name, like curry' : 'Ingredient, like chicken'}" value="${esc(this.q)}"><div class="seg"><button data-a="mdBy" data-v="name" aria-pressed="${this.by === 'name'}">By dish</button><button data-a="mdBy" data-v="ing" aria-pressed="${this.by === 'ing'}">By ingredient</button></div><div class="two"><button class="btn" data-a="mdGo">Search</button><button class="btn alt" data-a="mdRandom">Surprise me</button></div>
      ${(prefs().loves || []).length ? `<section class="stack"><h2>Your favourites</h2><div class="chips">${prefs().loves.map(l => `<button data-a="mdLove" data-v="${esc(l)}">${icon(l)} ${esc(cap(l))}</button>`).join('')}</div></section>` : ''}${have.length ? `<section class="stack"><h2>Use what you have</h2><div class="chips">${have.map(k => `<button data-a="mdHave" data-v="${MD_ASK[k]}">${ING[k].icon} ${cap(ING[k].name)}</button>`).join('')}</div></section>` : ''}${has('veg') || has('vegan') ? `<div class="chips">${(has('vegan') ? ['Vegan'] : ['Vegetarian','Vegan']).map(c => `<button data-a="mdCat" data-v="${c}">${c} recipes</button>`).join('')}</div>` : ''}<div id="mres" class="stack">${this.res()}</div><p class="small">Recipes and photos come from <a href="https://www.themealdb.com" target="_blank" rel="noopener" style="color:var(--link)">TheMealDB</a>. Only your search word is sent.</p>`; },
    res() { if (this.state === 'off') return mdOff; if (this.state === 'busy') return '<p class="mute" role="status">Searching…</p>'; if (this.state === 'fail') return '<p class="note">The recipe site didn\'t answer. Try again in a moment.</p>'; if (!this.list) return ''; if (!this.list.length) return '<p class="note">No recipes found. Try one simple word, like soup or chicken.</p>';
      const known = m => m.strInstructions !== undefined, bad = m => known(m) && dietCheck(mdNames(m)).no.length > 0, hid = diet().length ? this.list.filter(bad).length : 0, show = this.all ? this.list : this.list.filter(m => !diet().length || !bad(m));
      return `<h2>${show.length} recipe${show.length === 1 ? '' : 's'}</h2>${hid ? `<div class="row sp"><span class="small">${hid} ${this.all ? 'marked' : 'hidden'} because ${hid === 1 ? 'it doesn\'t' : 'they don\'t'} fit your diet.</span><button class="txt" data-a="mdAll">${this.all ? 'Hide' : 'Show'}</button></div>` : ''}${diet().length && this.list.some(m => !known(m)) ? '<p class="small">This search doesn\'t list ingredients. Open a recipe to see if it fits your diet.</p>' : ''}<div class="shelf">${show.map(m => `<button data-a="mdOpen" data-id="${esc(m.idMeal)}"><span class="pic"><img src="${esc(m.strMealThumb)}/small" alt="" loading="lazy" data-e="${icon(m.strMeal)}" style="object-fit:cover"></span><span class="cap"><b>${esc(m.strMeal)}</b><span class="small">${[m.strCategory, m.strCountry || m.strArea].filter(Boolean).map(esc).join(', ')}${diet().length && bad(m) ? '. <span class="flag">Doesn\'t fit</span>' : ''}</span></span></button>`).join('')}</div>`; },
    show() { const e = $('#mres', this.el); if (e) e.innerHTML = this.res(); },
    after() { const i = $('#mq', this.el); i.oninput = () => this.q = i.value; i.onkeydown = e => { if (e.key === 'Enter') { i.blur(); A.mdGo(); } }; }};
}
const MD_ASK = {chick:'chicken_breast', thigh:'chicken_thighs', mince:'minced_beef', egg:'eggs', pot:'potatoes', swe:'sweet_potatoes', rice:'rice', cpea:'chickpeas', lent:'lentils', kid:'kidney_beans', coco:'coconut_milk', mush:'mushrooms', spin:'spinach', but:'butternut_squash', cab:'cabbage', broc:'broccoli', feta:'feta', oats:'oats', avo:'avocado', ban:'banana', tuna:'tuna', marrow:'courgettes'};
async function mdRun(l, path) { if (!navigator.onLine) { l.state = 'off'; return l.show(); } l.state = 'busy'; l.show(); const t = l.tok = {}; try { const r = await mdGet(path); if (l.tok !== t) return; l.list = r; l.state = ''; } catch { if (l.tok !== t) return; l.state = 'fail'; } l.show(); }
const heatOf = r => ['mild','medium'].includes(prefs().spice) && (r.raw.some(x => /scotch bonnet|habanero|bird|ghost/i.test(x.n)) || r.raw.filter(x => /chill?i|cayenne|jalape|hot ?sauce|gochujang|harissa/i.test(x.n)).length > 1);
function mdRecipe(r) {
  return {kind:'mdRec', title:'Online recipe', r,
    view() {
      const n = r.ing.length ? recipeN(r) : null, bad = r.raw.filter(x => !x.k), guess = r.raw.filter(x => x.k && x.k !== '-' && !x.sure), av = r.ing.filter(([k]) => prefs().avoid.includes(k)).map(([k]) => ING[k].name), miss = r.tools.filter(t => prefs().tools[t] === false).map(t => TOOLS[t][1]);
      return `${r.img ? `<img class="photo" src="${esc(r.img)}" alt="" data-e="">` : ''}<div><h1 style="font-size:26px">${esc(r.name)}</h1><span class="small">${[r.cat, r.from].filter(Boolean).map(esc).join(', ')}. From TheMealDB${r.link ? `, <a href="${esc(r.link)}" target="_blank" rel="noopener" style="color:var(--link)">original recipe</a>` : ''}</span></div>
      ${dietNote(r)}${disliked(r) ? `<p class="note">Has something you dislike: ${esc(disliked(r))}.</p>` : ''}${heatOf(r) ? '<p class="note">This one may be hot. Start with half the chilli.</p>' : ''}${av.length ? `<p class="note">Contains food you avoid: ${av.map(esc).join(', ')}.</p>` : ''}${miss.length ? `<p class="note">Needs ${miss.join(' and ')}, which you said you don't have.</p>` : ''}
      <section class="card stack"><h2>Check these first</h2><p class="small">The recipe site doesn't give portions${r.said ? '' : ', '}${r.said ? ' in a fixed place, but the text mentions this number' : 'so this is a guess from the total calories'}. Times are estimated from the steps.</p><div class="two">${F('Portions', 'o-portions', r.portions)}${F('Days in the fridge', 'o-keep', r.keep)}${F('Prep minutes', 'o-prep', r.prep)}${F('Cooking minutes', 'o-cook', r.cook)}</div><div class="chips">${MEALS.map(m => `<button data-a="oMeal" data-v="${m}" aria-pressed="${r.meals.includes(m)}">${m}</button>`).join('')}</div></section>
      <section class="card stack" id="o-n">${this.nut()}</section>
      <section class="card"><h2>Ingredients</h2>${bad.length || guess.length ? `<p class="small" style="margin-top:4px">${bad.length ? `${bad.length} not matched to a food, so not counted. ` : ''}${guess.length ? `${guess.length} amount${guess.length === 1 ? ' is' : 's are'} a guess. ` : ''}Tap a line to fix it.</p>` : '<p class="small" style="margin-top:4px">Tap a line to change it.</p>'}<div class="list">${r.raw.map((x, i) => `<button class="item" data-a="oFix" data-i="${i}" style="min-height:52px"><span style="font-size:24px">${x.k === '-' ? '💧' : x.k ? ING[x.k].icon : '❔'}</span><span class="grow"><b>${esc(x.n)}</b><span class="small">${esc(x.m || 'No amount given')}</span></span><span class="small" style="text-align:right">${x.k === '-' ? '' : !x.k ? '<span class="flag">Not matched</span>' : x.fry ? '<span class="flag">Frying oil</span>' : `${x.g ? amt(x.k, x.g) : 'Not counted'}${x.sure ? '' : '<br><span class="flag">guess</span>'}`}</span></button>`).join('')}</div>${r.raw.some(x => x.fry) ? '<p class="small">For frying oil, 40 g is counted in total, since most of it stays in the pan.</p>' : ''}</section>
      <section class="card stack"><h2>Method</h2><ol class="steps">${r.steps.map(s => `<li>${stepText(s)}</li>`).join('')}</ol></section>
      <button class="btn wide" data-a="oSave">Save to my recipes</button><p class="small">Once saved it works offline, and you can plan it, shop for it and log it.</p>`; },
    nut() { const n = r.ing.length ? recipeN(r) : null; return n && n.kcal ? `<div class="row sp"><h2>One portion, estimated</h2><b>${Math.round(n.kcal)} kcal</b></div>${macros(n, targets())}` : '<p class="mute">No ingredients could be counted yet.</p>'; },
    after() { for (const k of ['portions','keep','prep','cook']) $('#o-' + k, this.el).oninput = e => { const v = num(e.target.value); if (v == null || (k === 'portions' && !v)) return; r[k] = k === 'keep' ? Math.min(5, Math.floor(v)) : v; r.t = Math.random(); $('#o-n', this.el).innerHTML = this.nut(); }; }};
}
Object.assign(PLAN_ACTIONS, {
  mdFindOpen: () => push(mdLayer()), mdBy: d => { cur().by = d.v; redraw(); },
  mdGo: () => { const l = cur(), q = l.q.trim(); if (q.length < 2) return toast('Type a dish or an ingredient.'); mdRun(l, l.by === 'name' ? 'search.php?s=' + encodeURIComponent(q) : 'filter.php?i=' + encodeURIComponent(q.toLowerCase().replace(/\s+/g, '_'))); },
  mdLove: d => { const l = cur(); l.by = 'name'; l.q = stem(d.v.toLowerCase()); redraw(); mdRun(l, 'search.php?s=' + encodeURIComponent(l.q)); },
  mdHave: d => { const l = cur(); l.by = 'ing'; l.q = d.v.replace(/_/g, ' '); redraw(); mdRun(l, 'filter.php?i=' + d.v); },
  mdAll: () => { const l = cur(); l.all = !l.all; l.show(); }, mdCat: d => mdRun(cur(), 'filter.php?c=' + d.v),
  mdRandom: async () => { const l = cur(); for (let i = 0; i < 5; i++) { await mdRun(l, 'random.php'); if (cur() !== l || l.state || !l.list?.[0] || !diet().length || !dietCheck(mdNames(l.list[0])).no.length) return; } },
  mdOpen: async (d, b) => { if (S.recipes['tm' + d.id]) return push(recipeLayer(S.recipes['tm' + d.id])); const l = cur(); let m = l.list.find(x => x.idMeal === d.id); if (!m?.strInstructions) { b.style.opacity = .5; try { m = (await mdGet('lookup.php?i=' + d.id))[0]; } catch {} b.style.opacity = ''; } if (cur() !== l) return; m?.strInstructions ? push(mdRecipe(fromMeal(m))) : toast('That recipe could not be loaded.'); },
  oMeal: d => { const r = cur().r; r.meals = r.meals.includes(d.v) ? r.meals.filter(x => x !== d.v) : [...r.meals, d.v]; redraw(); },
  oFix: d => { const l = cur(), x = l.r.raw[+d.i]; push({kind:'fix', title:x.n, x, view: () => `<p>The recipe says <b>${esc(x.m || 'no amount')}</b>${x.k && x.k !== '-' ? `, matched to <b>${esc(ING[x.k].name)}</b>` : ''}.</p>${x.k && x.k !== '-' ? `${F(`Amount in ${ING[x.k].unit === 'ml' ? 'ml' : 'grams'}`, 'fx-g', val(x.g/(ING[x.k].unit === 'ml' ? ING[x.k].gu : 1)))}<button class="btn wide" data-a="oAmt">Save amount</button>` : ''}<button class="btn alt wide" data-a="oPick">Match to ${x.k ? 'another' : 'a'} food</button><button class="btn alt wide" data-a="oNone">Don't count it</button>`}); },
  oAmt: () => { const x = cur().x, v = num($('#fx-g').value); if (v == null) return toast('Enter an amount.'); x.g = v*(ING[x.k].unit === 'ml' ? ING[x.k].gu : 1); x.sure = true; x.fry = false; oDone(); },
  oNone: () => { const x = cur().x; x.k = '-'; x.g = 0; x.sure = true; oDone(); },
  oPick: () => { const x = cur().x; openAdd('Snacks', e => { const f = foodById(e.foodId), key = 'f' + e.foodId; x.k = key; x.g = e.g; x.sure = true; x.fry = false; x.def = {key, icon:icon(f.name), name:f.name.toLowerCase(), place:'Cupboard', food:e.foodId, n:f.n, unit:'g', gu:1, quick:[50,100,250,500], pack:'', packG:0, days:30, basic:false, loose:true}; mdApply(stack.find(s => s.kind === 'mdRec').r); }); cur().q = x.n; redraw(); },
  oSave: async () => { const l = cur(), r = l.r; if (!r.meals.length) return toast('Choose at least one meal.'); if (!r.ing.length) return toast('Match at least one ingredient first.'); await put('recipes', {...r, t:Date.now()}); regDefs(); replace(recipeLayer(S.recipes[r.id])); toast('Saved to your recipes');
    if (r.img) fetch(r.img + '/medium').then(x => x.ok ? x.blob() : Promise.reject()).then(createImageBitmap).then(async b => { const c = S.recipes[r.id]; if (c) { const k = Math.min(1, 520/b.width); await put('recipes', {...c, pic:resized(b, b.width*k, b.height*k).toDataURL('image/jpeg', .78)}); if (cur()?.kind === 'recipe') redraw(); } }).catch(() => {}); }
});
function oDone() { mdApply(stack.find(s => s.kind === 'mdRec').r); history.back(); }
