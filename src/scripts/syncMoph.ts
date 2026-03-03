import * as cheerio from 'cheerio';
import * as fs from 'fs';
import * as path from 'path';

const BASE_URL = "https://www.moph.gov.lb/en/Drugs/index/3/4848/page:{}/sort:Drug.b_g/direction:asc";
const DB_PATH = path.join(process.cwd(), 'src/data/moph_database.json');

async function scrapePage(pageNum: number) {
  const url = BASE_URL.replace('{}', pageNum.toString());
  console.log(`Fetching page ${pageNum}...`);
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) return null;
    
    const html = await response.text();
    const $ = cheerio.load(html);
    const table = $('table');
    
    if (!table.length) return null;
    
    const drugs: any[] = [];
    table.find('tr').each((i, row) => {
      if (i === 0) return;
      
      const cols = $(row).find('td');
      if (cols.length >= 7) {
        const atc = $(cols[0]).text().trim();
        const name = $(cols[1]).text().trim();
        const bg = $(cols[2]).text().trim();
        const ingredientsText = $(cols[3]).text().trim();
        const ingredients = ingredientsText.split(',').map(s => s.trim()).filter(Boolean);
        const dosage = $(cols[4]).text().trim();
        const form = $(cols[5]).text().trim();
        const priceStr = $(cols[6]).text().trim().replace(' L.L', '').replace(/,/g, '');
        const price = parseFloat(priceStr);
        
        drugs.push({
          atc,
          name,
          bg,
          genericName: ingredientsText, // Use ingredients as generic name for better matching
          price: isNaN(price) ? "0" : price.toString(),
          currency: "LBP",
          description: `${form} - ${dosage}. Brand/Generic: ${bg}. ATC: ${atc}`,
          dosage,
          form,
          ingredients: ingredients.length > 0 ? ingredients : [ingredientsText],
          usage: "Please consult your healthcare provider for usage instructions.",
          timing: "Follow the dosage instructions provided by your physician."
        });
      }
    });
    
    return drugs;
  } catch (error) {
    console.error(`Error on page ${pageNum}:`, error);
    return null;
  }
}

export async function runScrape(maxPages: number = 200) {
  const allDrugs: any[] = [];
  
  for (let i = 1; i <= maxPages; i++) {
    const pageDrugs = await scrapePage(i);
    if (!pageDrugs || pageDrugs.length === 0) {
      console.log(`No more drugs found on page ${i} or error occurred.`);
      break;
    }
    allDrugs.push(...pageDrugs);
    // Respect the server by waiting 1 second between requests
    await new Promise(r => setTimeout(r, 1000)); 
  }
  
  if (allDrugs.length > 0) {
    // Save to JSON for the app
    fs.writeFileSync(DB_PATH, JSON.stringify(allDrugs, null, 2));
    
    // Also save to CSV as requested in the user's Python script
    const csvHeader = "ATC,Name,B_G,Ingredients,Dosage,Form,Price_LBP\n";
    const csvRows = allDrugs.map(d => {
      // Escape commas in fields
      const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
      return `${escape(d.atc)},${escape(d.name)},${escape(d.bg || '')},${escape(d.ingredients.join(', '))},${escape(d.dosage)},${escape(d.form)},${d.price}`;
    }).join('\n');
    
    const CSV_PATH = path.join(process.cwd(), 'lebanon_drugs.csv');
    fs.writeFileSync(CSV_PATH, csvHeader + csvRows);
    
    console.log(`Successfully updated database with ${allDrugs.length} drugs.`);
    console.log(`Export Complete: lebanon_drugs.csv`);
    return allDrugs.length;
  } else {
    console.error("Failed to scrape any drugs. Database not updated.");
    return 0;
  }
}

// Only run if called directly
if (process.argv[1] === path.resolve(process.cwd(), 'src/scripts/syncMoph.ts')) {
  runScrape(1000); 
}
