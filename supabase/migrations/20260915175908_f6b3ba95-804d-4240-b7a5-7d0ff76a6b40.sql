
INSERT INTO public.branches (slug, name_ar, name_en, phone, address_ar, address_en, lat, lng, logo_url, cover_url, brand_color, working_hours)
VALUES ('new-damietta', 'تاج محل — دمياط الجديدة', 'Taj Mahal — New Damietta', '+201220001234',
 'الحي الأول، شارع الجلاء، دمياط الجديدة، دمياط', 'District 1, El Galaa St., New Damietta, Damietta',
 31.4413, 31.6564, '/food/logo.jpg', '/food/cover.jpg', '#E8643C',
 '{"sat":["10:00","02:00"],"sun":["10:00","02:00"],"mon":["10:00","02:00"],"tue":["10:00","02:00"],"wed":["10:00","02:00"],"thu":["10:00","03:00"],"fri":["12:00","03:00"]}'::jsonb);

INSERT INTO public.categories (branch_id, name_ar, name_en, sort_order, image_url)
SELECT b.id, v.ar, v.en, v.so, v.img FROM public.branches b, (VALUES
 ('العروض','Offers',1,'/food/offers.jpg'),
 ('كورنر الدجاج','Chicken Corner',2,'/food/chicken.jpg'),
 ('المشويات','Grills',3,'/food/grills.jpg'),
 ('الوجبات','Meals',4,'/food/meals.jpg'),
 ('المكرونة','Pasta',5,'/food/pasta.jpg'),
 ('المقبلات','Appetizers',6,'/food/appetizers.jpg'),
 ('وجبات الأطفال','Kids Meals',7,'/food/kids.jpg'),
 ('السلطات','Salads',8,'/food/salads.jpg'),
 ('العصائر الطازجة','Fresh Juices',9,'/food/juices.jpg'),
 ('المشروبات الغازية','Soft Drinks',10,'/food/softdrinks.jpg'),
 ('الوافل','Waffles',11,'/food/waffles.jpg'),
 ('الآيس كوفي','Iced Coffee',12,'/food/icedcoffee.jpg'),
 ('الحلويات','Desserts',13,'/food/desserts.jpg'),
 ('الشاورما','Shawarma',14,'/food/shawarma.jpg'),
 ('السندوتشات','Sandwiches',15,'/food/sandwiches.jpg'),
 ('البيتزا الإيطالية','Italian Pizza',16,'/food/pizza.jpg'),
 ('الفطير الحادق','Savory Fateer',17,'/food/fateer-savory.jpg'),
 ('الفطير الحلو','Sweet Fateer',18,'/food/fateer-sweet.jpg'),
 ('الكريب','Crepes',19,'/food/crepes.jpg'),
 ('البرجر','Burgers',20,'/food/burgers.jpg')
) AS v(ar,en,so,img) WHERE b.slug = 'new-damietta';

INSERT INTO public.items (category_id, name_ar, name_en, description_ar, description_en, base_price, image_url, tags, calories, sort_order, is_available)
SELECT c.id, v.ar, v.en, v.dar, v.den, v.price, c.image_url, v.tags::text[], v.cal, v.so, v.avail
FROM public.categories c
JOIN (VALUES
 ('Offers','وجبة العائلة','Family Feast','فرخة كاملة مشوية مع أرز وسلطة وخبز بلدي','Whole grilled chicken with rice, salad and baladi bread',26500,'{bestseller}',1850,1,true),
 ('Offers','عرض الاثنين','Duo Offer','ساندوتش شاورما + بطاطس + مشروب غازي','Shawarma sandwich + fries + soft drink',13500,'{new}',980,2,true),
 ('Offers','عرض البيتزا','Pizza Combo','بيتزا وسط + عصير برتقال طازج','Medium pizza + fresh orange juice',18900,'{}',1200,3,true),
 ('Chicken Corner','بروست دجاج ٤ قطع','Crispy Chicken 4 pcs','دجاج مقرمش متبل بخلطة تاج الخاصة','Crispy chicken marinated in our house blend',14500,'{bestseller}',920,1,true),
 ('Chicken Corner','ستريبس دجاج','Chicken Strips','٦ قطع ستريبس مقرمشة مع صوص الرانش','6 crunchy strips served with ranch',12500,'{}',760,2,true),
 ('Chicken Corner','دجاج حار','Spicy Chicken','بروست حار بتوابل الفلفل الأحمر','Hot broast with red chilli spices',15500,'{spicy}',940,3,true),
 ('Chicken Corner','ربع فرخة مشوية','Quarter Grilled Chicken','ربع فرخة مشوية على الفحم','Charcoal grilled quarter chicken',11000,'{}',540,4,true),
 ('Grills','كباب لحم','Meat Kebab','كباب لحم بلدي مشوي على الفحم مع صوص الطحينة','Charcoal grilled baladi beef kebab with tahini',24500,'{bestseller}',780,1,true),
 ('Grills','كفتة مشوية','Grilled Kofta','كفتة لحم مفرومة بالبقدونس والبصل','Minced meat kofta with parsley and onion',21500,'{}',720,2,true),
 ('Grills','ريش ضاني','Lamb Chops','ريش ضاني طازجة متبلة بالأعشاب','Fresh lamb chops marinated in herbs',26800,'{}',860,3,true),
 ('Grills','مشكل مشويات','Mixed Grill','كباب وكفتة وشيش طاووق في طبق واحد','Kebab, kofta and shish tawook in one plate',26900,'{bestseller}',1150,4,true),
 ('Grills','شيش طاووق','Shish Tawook','مكعبات صدور دجاج متبلة باللبن الزبادي','Chicken breast cubes marinated in yoghurt',19500,'{}',620,5,true),
 ('Meals','وجبة كباب','Kebab Meal','كباب مع أرز وسلطة وطحينة','Kebab with rice, salad and tahini',25900,'{}',1240,1,true),
 ('Meals','وجبة بروست','Broast Meal','٣ قطع بروست مع بطاطس وكول سلو ومشروب','3 pcs broast with fries, coleslaw and drink',17500,'{bestseller}',1320,2,true),
 ('Meals','وجبة شيش طاووق','Tawook Meal','شيش طاووق مع أرز بالشعرية وسلطة','Shish tawook with vermicelli rice and salad',22500,'{}',1080,3,true),
 ('Meals','وجبة كفتة','Kofta Meal','كفتة مشوية مع بطاطس محمرة وسلطة','Grilled kofta with fried potatoes and salad',23500,'{}',1160,4,true),
 ('Pasta','مكرونة بالبشاميل','Pasta Béchamel','مكرونة بالفرن باللحم المفروم والبشاميل','Oven pasta with minced meat and béchamel',13500,'{bestseller}',890,1,true),
 ('Pasta','مكرونة ألفريدو بالدجاج','Chicken Alfredo','فيتوتشيني بصوص الكريمة والدجاج المشوي','Fettuccine in cream sauce with grilled chicken',16500,'{}',940,2,true),
 ('Pasta','بيني أرابياتا','Penne Arrabbiata','بيني بصوص الطماطم الحار والثوم','Penne in spicy tomato garlic sauce',12500,'{spicy}',680,3,true),
 ('Pasta','مكرونة بالخضار','Vegetable Pasta','مكرونة بصوص الطماطم والخضار الموسمية','Pasta with tomato sauce and seasonal veg',11000,'{}',610,4,true),
 ('Appetizers','بطاطس مقلية','French Fries','بطاطس ذهبية مقرمشة مع الكاتشب','Golden crispy fries with ketchup',4500,'{}',420,1,true),
 ('Appetizers','بطاطس بالجبنة','Cheesy Fries','بطاطس بصوص الجبنة الشيدر','Fries topped with cheddar sauce',7500,'{bestseller}',560,2,true),
 ('Appetizers','حلقات بصل','Onion Rings','حلقات بصل مقرمشة','Crunchy battered onion rings',5500,'{}',480,3,true),
 ('Appetizers','موزاريلا ستيكس','Mozzarella Sticks','٦ أصابع موزاريلا مقرمشة مع صوص مارينارا','6 crispy mozzarella sticks with marinara',9500,'{}',620,4,true),
 ('Appetizers','أجنحة بافلو','Buffalo Wings','٨ أجنحة بصوص البافلو الحار','8 wings tossed in hot buffalo sauce',11500,'{spicy}',700,5,true),
 ('Kids Meals','وجبة الأطفال ناجتس','Kids Nuggets','٤ ناجتس دجاج مع بطاطس وعصير ولعبة','4 nuggets with fries, juice and a toy',9900,'{}',540,1,true),
 ('Kids Meals','وجبة الأطفال برجر','Kids Burger','برجر صغير مع بطاطس وعصير','Mini burger with fries and juice',10900,'{}',620,2,true),
 ('Kids Meals','وجبة الأطفال مكرونة','Kids Pasta','مكرونة بصوص الطماطم مع عصير','Tomato sauce pasta with juice',8900,'{}',480,3,true),
 ('Salads','سلطة سيزر بالدجاج','Chicken Caesar','خس رومين وصدور دجاج مشوية وبارميزان','Romaine, grilled chicken and parmesan',13500,'{}',420,1,true),
 ('Salads','سلطة بلدي','Baladi Salad','طماطم وخيار وجرجير وليمون','Tomato, cucumber, rocket and lemon',5500,'{}',180,2,true),
 ('Salads','كول سلو','Coleslaw','كرنب وجزر بصوص المايونيز','Cabbage and carrot in mayo dressing',4500,'{}',220,3,true),
 ('Salads','بابا غنوج','Baba Ghanoush','باذنجان مشوي بالطحينة والثوم','Smoked aubergine with tahini and garlic',6500,'{}',260,4,true),
 ('Fresh Juices','عصير برتقال','Fresh Orange','برتقال بلدي معصور طازج','Freshly squeezed baladi orange',5500,'{}',140,1,true),
 ('Fresh Juices','عصير مانجو','Mango Juice','مانجو عويس طازجة','Fresh Owais mango',7500,'{bestseller}',210,2,true),
 ('Fresh Juices','عصير ليمون بالنعناع','Lemon Mint','ليمون طازج بالنعناع','Fresh lemon with mint',5000,'{}',120,3,true),
 ('Fresh Juices','كوكتيل فواكه','Fruit Cocktail','مانجو وفراولة وموز وقشطة','Mango, strawberry, banana and cream',9500,'{}',320,4,true),
 ('Fresh Juices','عصير فراولة','Strawberry Juice','فراولة طازجة معصورة','Freshly blended strawberry',6500,'{}',180,5,false),
 ('Soft Drinks','كوكاكولا','Coca-Cola','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',140,1,true),
 ('Soft Drinks','سبرايت','Sprite','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',140,2,true),
 ('Soft Drinks','فانتا','Fanta','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',150,3,true),
 ('Soft Drinks','مياه معدنية','Mineral Water','زجاجة ٦٠٠ مل','600 ml bottle',1500,'{}',0,4,true),
 ('Waffles','وافل بالنوتيلا','Nutella Waffle','وافل بلجيكي بالنوتيلا والبندق','Belgian waffle with Nutella and hazelnut',10500,'{bestseller}',720,1,true),
 ('Waffles','وافل بالفراولة','Strawberry Waffle','وافل بالفراولة الطازجة والكريمة','Waffle with fresh strawberry and cream',11500,'{}',680,2,true),
 ('Waffles','وافل لوتس','Lotus Waffle','وافل بصوص اللوتس والبسكويت','Waffle with lotus spread and biscuit',12500,'{new}',760,3,true),
 ('Iced Coffee','آيس لاتيه','Iced Latte','إسبريسو مزدوج مع لبن بارد','Double espresso over cold milk',8500,'{}',180,1,true),
 ('Iced Coffee','آيس موكا','Iced Mocha','قهوة باردة بالشوكولاتة والكريمة','Cold coffee with chocolate and cream',9500,'{bestseller}',280,2,true),
 ('Iced Coffee','آيس كراميل ماكياتو','Iced Caramel Macchiato','لاتيه بارد بصوص الكراميل','Cold latte with caramel sauce',10500,'{}',260,3,true),
 ('Iced Coffee','فرابتشينو','Frappuccino','قهوة مثلجة مخفوقة بالكريمة','Blended iced coffee with whipped cream',11500,'{}',320,4,true),
 ('Desserts','أم علي','Om Ali','حلوى مصرية بالمكسرات واللبن','Egyptian bread pudding with nuts and milk',9500,'{bestseller}',620,1,true),
 ('Desserts','تشيز كيك','Cheesecake','قطعة تشيز كيك بصوص الفراولة','Cheesecake slice with strawberry sauce',11500,'{}',540,2,true),
 ('Desserts','براوني بالشوكولاتة','Chocolate Brownie','براوني ساخن مع آيس كريم فانيليا','Warm brownie with vanilla ice cream',12500,'{}',680,3,true),
 ('Desserts','رز بلبن','Rice Pudding','رز بلبن بالفستق','Rice pudding with pistachio',7500,'{}',420,4,true),
 ('Shawarma','شاورما دجاج','Chicken Shawarma','شاورما دجاج بصوص الثومية والخيار المخلل','Chicken shawarma with garlic sauce and pickles',8500,'{bestseller}',560,1,true),
 ('Shawarma','شاورما لحم','Meat Shawarma','شاورما لحم بالطحينة والطماطم','Beef shawarma with tahini and tomato',11500,'{}',640,2,true),
 ('Shawarma','صاج شاورما','Shawarma Saj','شاورما في خبز الصاج بالجبنة','Shawarma in saj bread with cheese',13500,'{}',720,3,true),
 ('Shawarma','طبق شاورما','Shawarma Plate','شاورما مع أرز وسلطة وخبز','Shawarma with rice, salad and bread',18500,'{}',980,4,true),
 ('Sandwiches','ساندوتش كفتة','Kofta Sandwich','كفتة مشوية في خبز بلدي مع طحينة','Grilled kofta in baladi bread with tahini',10500,'{}',580,1,true),
 ('Sandwiches','ساندوتش شيش طاووق','Tawook Sandwich','شيش طاووق مع صوص الثوم','Shish tawook with garlic sauce',9500,'{}',520,2,true),
 ('Sandwiches','ساندوتش فراخ كرسبي','Crispy Chicken Sandwich','فيليه دجاج مقرمش مع الخس والمايونيز','Crispy chicken fillet with lettuce and mayo',9900,'{bestseller}',640,3,true),
 ('Sandwiches','ساندوتش سجق','Sausage Sandwich','سجق شرقي حار بالطماطم','Spicy oriental sausage with tomato',8500,'{spicy}',560,4,true),
 ('Italian Pizza','بيتزا مارجريتا','Margherita Pizza','صوص طماطم وموزاريلا وريحان','Tomato sauce, mozzarella and basil',10900,'{}',820,1,true),
 ('Italian Pizza','بيتزا بيبروني','Pepperoni Pizza','بيبروني مع موزاريلا وأوريجانو','Pepperoni with mozzarella and oregano',14900,'{bestseller}',960,2,true),
 ('Italian Pizza','بيتزا فراخ باربكيو','BBQ Chicken Pizza','دجاج مشوي بصوص الباربكيو والبصل','Grilled chicken, BBQ sauce and onion',15900,'{}',1010,3,true),
 ('Italian Pizza','بيتزا مشكل جبن','Four Cheese Pizza','موزاريلا ورومي وشيدر وجبنة بيضاء','Mozzarella, roumy, cheddar and white cheese',16900,'{}',1080,4,true),
 ('Italian Pizza','بيتزا سي فود','Seafood Pizza','جمبري وكاليماري مع صوص أبيض','Shrimp and calamari with white sauce',20900,'{new}',1120,5,true),
 ('Savory Fateer','فطير باللحمة المفرومة','Minced Meat Fateer','فطير مشلتت باللحمة المفرومة والبصل','Layered fateer with minced meat and onion',16500,'{bestseller}',1180,1,true),
 ('Savory Fateer','فطير مشكل','Mixed Fateer','لحمة وسجق وجبنة وزيتون','Meat, sausage, cheese and olives',18500,'{}',1260,2,true),
 ('Savory Fateer','فطير بالجبنة الرومي','Roumy Cheese Fateer','فطير بالجبنة الرومي والطماطم','Fateer with roumy cheese and tomato',13500,'{}',980,3,true),
 ('Sweet Fateer','فطير بالعسل والقشطة','Honey & Cream Fateer','فطير مشلتت بالعسل الأبيض والقشطة','Layered fateer with honey and clotted cream',14500,'{bestseller}',1120,1,true),
 ('Sweet Fateer','فطير بالنوتيلا','Nutella Fateer','فطير بالنوتيلا والمكسرات','Fateer with Nutella and nuts',15500,'{}',1180,2,true),
 ('Sweet Fateer','فطير سادة بالسكر','Sugar Fateer','فطير مشلتت بالسكر البودرة','Layered fateer with powdered sugar',9500,'{}',860,3,true),
 ('Crepes','كريب دجاج','Chicken Crepe','كريب محشو دجاج وموزاريلا وفطر','Crepe stuffed with chicken, mozzarella and mushroom',14500,'{bestseller}',880,1,true),
 ('Crepes','كريب لحمة','Meat Crepe','كريب باللحمة المفرومة والجبنة','Crepe with minced meat and cheese',15500,'{}',920,2,true),
 ('Crepes','كريب نوتيلا','Nutella Crepe','كريب حلو بالنوتيلا والموز','Sweet crepe with Nutella and banana',11500,'{}',760,3,true),
 ('Burgers','برجر كلاسيك','Classic Burger','قرص لحم بلدي ١٥٠ جم مع جبنة شيدر','150g baladi beef patty with cheddar',11500,'{}',680,1,true),
 ('Burgers','دوبل تشيز برجر','Double Cheeseburger','قرصين لحم مع جبنة مزدوجة وصوص خاص','Two patties, double cheese and special sauce',16500,'{bestseller}',980,2,true),
 ('Burgers','برجر مشروم','Mushroom Burger','لحم مشوي مع فطر وصوص الكريمة','Grilled beef with mushroom cream sauce',15500,'{}',890,3,true),
 ('Burgers','برجر حار','Spicy Burger','لحم متبل بالهالبينو والصوص الحار','Beef with jalapeño and hot sauce',14500,'{spicy}',870,4,true)
) AS v(cat,ar,en,dar,den,price,tags,cal,so,avail) ON c.name_en = v.cat;

INSERT INTO public.item_variants (item_id, name_ar, name_en, price_delta, is_default, sort_order)
SELECT i.id, v.ar, v.en, v.d, v.def, v.so
FROM public.items i
JOIN public.categories c ON c.id = i.category_id
JOIN (VALUES
 ('وسط','Medium',0,true,1),
 ('كبير','Large',7000,false,2)
) AS v(ar,en,d,def,so) ON true
WHERE c.name_en IN ('Italian Pizza','Savory Fateer','Sweet Fateer');

INSERT INTO public.item_variants (item_id, name_ar, name_en, price_delta, is_default, sort_order)
SELECT i.id, v.ar, v.en, v.d, v.def, v.so
FROM public.items i
JOIN public.categories c ON c.id = i.category_id
JOIN (VALUES
 ('صغير','Small',0,true,1),
 ('وسط','Medium',2000,false,2),
 ('كبير','Large',4000,false,3)
) AS v(ar,en,d,def,so) ON true
WHERE c.name_en IN ('Fresh Juices','Iced Coffee');

WITH g AS (
  INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
  SELECT i.id, 'الإضافات', 'Add-ons', false, 0, 4, 2
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
  WHERE c.name_en IN ('Italian Pizza','Burgers','Sandwiches','Shawarma','Crepes','Savory Fateer')
  RETURNING id
)
INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so FROM g JOIN (VALUES
 ('جبنة إضافية','Extra Cheese',1500,1),
 ('صوص ثومية','Garlic Sauce',500,2),
 ('صوص باربكيو','BBQ Sauce',500,3),
 ('هالبينو حار','Spicy Jalapeño',1000,4)
) AS v(ar,en,d,so) ON true;

WITH g AS (
  INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
  SELECT i.id, 'اختر المشروب', 'Choose your drink', true, 1, 1, 1
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
  WHERE c.name_en IN ('Meals','Offers','Kids Meals')
  RETURNING id
)
INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so FROM g JOIN (VALUES
 ('كوكاكولا','Coca-Cola',0,1),
 ('سبرايت','Sprite',0,2),
 ('عصير برتقال طازج','Fresh Orange Juice',2500,3),
 ('مياه معدنية','Mineral Water',0,4)
) AS v(ar,en,d,so) ON true;

WITH g AS (
  INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
  SELECT i.id, 'درجة الحرارة', 'Spice level', true, 1, 1, 1
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
  WHERE c.name_en IN ('Chicken Corner','Grills')
  RETURNING id
)
INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so FROM g JOIN (VALUES
 ('عادي','Mild',0,1),
 ('وسط','Medium',0,2),
 ('حار','Hot',0,3)
) AS v(ar,en,d,so) ON true;
