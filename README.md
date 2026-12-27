# David's counter

A food log for your phone: calories, macros, 10 vitamins and minerals, water, saved meals, label photos and barcodes.

## Put it online (once)
1. On github.com, create a new **public** repository called `kosboek`.
2. Choose **uploading an existing file**, drag in everything from this folder (including the `vendor` folder), and commit.
3. Go to **Settings > Pages**. Under Branch choose `main` and `/ (root)`, then Save.
4. After a minute or two the app is at `https://YOUR-USERNAME.github.io/kosboek/`.

## Install it on Android
Open that address in Chrome on your phone, then tap **Install** in the app (or Chrome's menu > Add to Home screen > Install). Open it once with internet so the label scanner can download.

## Update it
1. Change the files, and change `VERSION` at the top of `sw.js`.
2. Upload the changed files to the same repository.
3. Next time you open the app with internet, it offers the update. Your history stays.

Keep the same web address. Your data belongs to that address, so moving the app means saving a backup in Settings first, then restoring it.

Online recipes use TheMealDB's free test key, which is meant for personal and educational projects. If you ever put this on an app store, you need a supporter key from themealdb.com.

**Never upload backups or your preferences file here.** This repository is public. Those files belong on your phone.

## What each file does
- `core.js`: nutrients, target formulas, reading numbers from label text
- `app.js`: screens and saving
- `recipes.js`: ingredients and recipes
- `planner.js`: kitchen questions, suggestions, week plan and shopping list
- `diet.js`: vegetarian, vegan, pescatarian, Adventist, halal and kosher rules
- `personal.js`: preferences, calendar reminders, weight and repeating a day
- `local.js`: South African products, from their labels
- `mealdb.js`: online recipes from TheMealDB, turned into grams
- `online.js`: product search and barcode lookup in Open Food Facts (ODbL, https://openfoodfacts.org)
- `look.js`: food icons, the plate and rings
- `foods.js`: general food values (USDA SR28, public domain)
- `sw.js`: offline use and updates
- `vendor/`: Tesseract.js (Apache 2.0), ZXing (Apache 2.0), Gabarito and Figtree fonts (OFL)
