const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const html = fs.readFileSync('index.html', 'utf8');
function slice(start, end) {
  const i = html.indexOf(start), j = html.indexOf(end, i);
  assert(i >= 0 && j > i, `Missing ${start} or ${end}`);
  return html.slice(i, j);
}
const imports = {2026: {weeks: {}}, 2015: {weeks: {}}};
for (let week=1; week<=53; week++) imports[2026].weeks[`2026-${String(week).padStart(2,'0')}`]={week,total:week*10,isComplete:true,categories:{ROSAS:week}};
imports[2015].weeks['2015-01']={week:1,total:77,isComplete:true,categories:{ROSAS:7}};
const rows={};
for(let week=1;week<=52;week++) rows[`2027-${week}`]={year:2027,week,status:'future',currentForecast:0};
const values={annualProjectionFrom:{value:1},annualProjectionTo:{value:52},annualProjectionGrowth:{value:10},annualProjectionBase:{value:'previous'}};
const ctx={Date,Math,Number,String,Object,Array,JSON,console,
  ensureAnnualPlanning:()=>({imports}),
  annualYearData:()=>({year:2027,weeks:rows}),
  annualYearSettings:()=>({previousYear:2026,comparableYear:2015}),
  annualWeekStatus:()=> 'future',cloneData:x=>JSON.parse(JSON.stringify(x)),
  document:{getElementById:id=>values[id]},
};
vm.createContext(ctx);
vm.runInContext(slice('function getISOWeekRange(', 'function weekKey('),ctx);
vm.runInContext(slice('function annualKey(', 'function dateIso('),ctx);
vm.runInContext(slice('function dateIso(', 'function isoYearForDate('),ctx);
vm.runInContext(slice('function annualImportWeek(', 'function annualCampaignWeekNumber('),ctx);
vm.runInContext(slice('function annualWeekCoverage(', 'function annualWeeksFromShipmentRecords('),ctx);
vm.runInContext(slice('function projectionPreview(', 'function applyAnnualProjection('),ctx);
vm.runInContext(slice('function updateAnnualRowFromImports(', 'function annualRowUsesImportedReal('),ctx);
for(let week=1;week<=52;week++) {
  assert.strictEqual(ctx.annualReferenceWeekNumber(2027,week,2026),week+1);
  assert.strictEqual(ctx.annualReferenceImport(rows[`2027-${week}`],2026).total,(week+1)*10);
}
assert.strictEqual(ctx.annualReferenceWeekNumber(2027,1,2015),1);
assert.strictEqual(ctx.annualReferenceWeekNumber(2026,1,2025),1);
assert.match(ctx.annualReferenceLabel(rows['2027-1'],2026),/S02 2026/);
assert.match(ctx.annualReferenceLabel(rows['2027-52'],2026),/S53 2026/);
ctx.updateAnnualRowFromImports(rows['2027-1']);
assert.strictEqual(rows['2027-1'].previousYearRealTotal,20);
assert.strictEqual(rows['2027-1'].comparableRealTotal,77);
const projection=ctx.projectionPreview();
assert.strictEqual(projection.applicable.length,52);
assert.strictEqual(projection.applicable[0].base.total,20);
assert.strictEqual(projection.applicable[51].base.total,530);
assert.strictEqual(projection.newTotal,projection.applicable.reduce((s,x)=>s+Math.round(x.base.total*1.1),0));
assert.match(ctx.annualReferenceTooltip(rows['2027-52'],2026),/Comprueba la cobertura/);
imports[2026].coverageIntervals=[{start:'2026-12-28',end:'2027-01-01'}];
assert.doesNotMatch(ctx.annualReferenceTooltip(rows['2027-52'],2026),/Comprueba la cobertura/);
assert(html.includes("annualReferenceImport(row,settings.previousYear)?.categories?.[series]"));
assert(html.includes("annualReferenceImport(row,settings.comparableYear)?.categories?.[series]"));
assert(html.includes("to:Number(year)===2026?'2027-01-03'"));
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(x=>x.trim());
for (const script of scripts) new vm.Script(script);
console.log(`OK: 52 referencias, proyecciones, límites ISO, gráficos y ${scripts.length} scripts`);
