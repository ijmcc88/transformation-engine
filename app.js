(() => {
  const STORAGE_KEY = 'transformation-engine-v1-4';

  const SHIFTS = ['', 'Day', 'Mid', 'Paeds Mid', 'Late', 'On-call', 'SPA', 'CADRE', 'AL', 'Off'];
  const EQUIPMENT = ['', 'Full gym', 'Home dumbbells + bench', 'Hotel gym', 'Cardio/swim only', 'No gym'];
  const CONSTRAINTS = ['', 'Must train early', 'No training', 'Cardio/swim only', 'Travel/social', 'Home/hotel only'];
  const VARIANCE_TYPES = ['Missed workout', 'Swapped workout', 'Extra cardio/swim', 'Diet deviation', 'Social flexibility', 'Work snacks/grazing', 'Poor sleep/fatigue', 'Other'];
  const IMPACTS = ['Helpful', 'Neutral', 'Minor issue', 'Moderate issue', 'Major issue'];
  const LIFTS = ['Upper Push', 'Lower + Core', 'Upper Pull', 'Super Arms'];
  const ARM_HEAVY = new Set(['Upper Push', 'Upper Pull', 'Super Arms']);

  const exercise = (name, prescription, notes, extra = {}) => ({
    name,
    prescription,
    notes,
    optional: Boolean(extra.optional),
    finisher: Boolean(extra.finisher),
    home: extra.home || name,
    hotel: extra.hotel || name,
  });

  const WORKOUTS = {
    'Upper Push': {
      purpose: 'Upper chest, delts, pressing strength and optional light arm frequency.',
      exercises: [
        exercise('Incline Machine or Smith Press', '5 x 6-8', 'Main upper-chest strength movement.', { home: 'Incline DB Press', hotel: 'Incline DB or Machine Press' }),
        exercise('Incline DB Press', '4 x 8-10', 'Secondary upper-chest volume.'),
        exercise('Seated DB Shoulder Press', '3-4 x 8-10', 'Controlled delt press.'),
        exercise('Cable Lateral Raise', '4 x 12-15', 'Rounded-delt work.', { home: 'DB Lateral Raise', hotel: 'DB/Cable Lateral Raise' }),
        exercise('High-to-Low Cable Fly / Chest Fly', '3 x 12-15', 'Chest finisher; flat DB fly counts here, not as extra volume.', { home: 'DB Fly / Press-Around', hotel: 'Cable/Pec Deck/DB Fly' }),
        exercise('Optional Triceps Pushdown', '2-3 x 10-12', 'Only if recovery allows.', { optional: true, home: 'DB Skullcrusher / Close-Grip DB Press' }),
        exercise('Optional Cable Hammer Curl Add-On', '2 x 10-12', 'Light arm-frequency add-on only.', { optional: true, home: 'DB Hammer Curl' }),
      ],
    },
    'Lower + Core': {
      purpose: 'Balanced athletic legs and trunk strength without making the programme leg-dominant.',
      exercises: [
        exercise('Back Squat', '5 x 5', 'Primary lower-body strength.', { home: 'Goblet Squat / DB Front Squat', hotel: 'Leg Press or Goblet Squat' }),
        exercise('Romanian Deadlift', '4 x 6-8', 'Hamstrings/glutes; hinge position stays strict.', { home: 'DB Romanian Deadlift', hotel: 'DB Romanian Deadlift' }),
        exercise('Bulgarian Split Squat', '3 x 8-10/leg', 'Unilateral leg work.'),
        exercise('Leg Extension', '3 x 10-12', 'Quad volume.', { home: 'Tempo Goblet Squat', hotel: 'Leg Extension or Leg Press' }),
        exercise('Hamstring Curl', '3 x 10-12', 'Hamstring isolation.', { home: 'Slider Curl / Hamstring Walkout' }),
        exercise('Ab Wheel', '4 x 8-10', 'Anti-extension core.'),
        exercise('Dead Bugs', '3 x 10/side', 'Controlled trunk work.'),
        exercise('Optional Cable Crunch OR Light Cable Twist', 'Alternate weekly', 'Trunk accessory.', { optional: true, home: 'Side Plank / Dead Bug Variation' }),
      ],
    },
    'Upper Pull': {
      purpose: 'Back width/thickness, rear delts and controlled biceps support for V-taper.',
      exercises: [
        exercise('Lat Pulldown', '5 x 8-10', 'Primary vertical pull.', { home: 'DB Pullover / Band Pulldown' }),
        exercise('Straight-Arm Pulldown', '3 x 12-15', 'Lat isolation and width focus.', { home: 'DB Pullover' }),
        exercise('Seated Row', '3-4 x 8-10', 'Main horizontal pull.', { home: 'Chest-Supported DB Row', hotel: 'Cable/Machine Row' }),
        exercise('Chest-Supported Row', '3 x 10-12', 'Upper-back thickness.'),
        exercise('Rear Delt Fly', '3 x 15-20', 'Rear delts and shoulder roundness.'),
        exercise('Optional Incline DB Curl', '2-3 x 10-12', 'Biceps support without compromising Super Arms.', { optional: true }),
        exercise('Optional Rope Triceps Extension', '2 x 10-12', 'Only if arm recovery is good.', { optional: true, home: 'DB Overhead Extension' }),
      ],
    },
    'Super Arms': {
      purpose: 'Dedicated arm-dominance day with triceps-led thickness, biceps volume and finishers.',
      exercises: [
        exercise('Warm-up Row', '10 minutes', 'Top of Zone 2 / low Zone 3.'),
        exercise('EZ or Machine Preacher Curl', '3 x 8-10', 'Strict biceps loading.', { home: 'Incline DB Curl' }),
        exercise('Cable Pushdown', '3-4 x 10-12', 'Main triceps pushdown.', { home: 'DB Skullcrusher / Close-Grip DB Press' }),
        exercise('Incline DB Curl', '3-4 x 10-12, 3s eccentric', 'Long-head biceps bias.'),
        exercise('Overhead Rope Extension', '3-4 x 12-15', 'Long-head triceps.', { home: 'DB Overhead Extension' }),
        exercise('Hammer Curl', '3 x 10-12', 'Brachialis/forearm contribution.'),
        exercise('Bayesian Cable Curl', '3 x 12-15', 'High-tension curl finisher.', { home: 'Incline DB Curl Substitute', hotel: 'Cable Curl or Incline DB Curl' }),
        exercise("Farmer's Carries", '2-4 carries', 'Default finisher where time allows.', { finisher: true }),
        exercise('Optional Cable Pushdown Drop Set', '5 drops x ~10 reps', 'Pump finisher only.', { optional: true, finisher: true, home: 'Omit at home' }),
      ],
    },
    'Cardio/Swim': {
      purpose: 'Cut support, aerobic conditioning, low-impact upper-body work and decompression.',
      exercises: [
        exercise('Zone 2 cardio', '20 minutes', 'Bike or equivalent.'),
        exercise('Skillmill high/low intervals', '15 minutes', 'Aim Zone 3-4 without burying recovery.'),
        exercise('Swim', '1 km', 'Technique-led low-impact conditioning and mental reset.'),
      ],
    },
  };

  const state = {
    tab: 'calendar',
    rows: makeBlankRows(),
    variances: [],
    selectedWorkout: 'Upper Push',
    workoutMode: 'full',
    includeOptional: true,
    includeFinishers: true,
    rotaText: '',
    notice: '',
  };

  function pad2(n) { return String(n).padStart(2, '0'); }
  function toIsoDate(date) { return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`; }
  function addDays(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return d; }
  function tomorrowIso() { return toIsoDate(addDays(new Date(), 1)); }
  function makeBlankRows(startIso = tomorrowIso(), days = 14) {
    const start = new Date(`${startIso}T12:00:00`);
    return Array.from({ length: days }, (_, i) => ({ date: toIsoDate(addDays(start, i)), shift: '', equipment: '', constraint: '', note: '' }));
  }
  function formatDate(iso) {
    if (!iso) return '';
    return new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
  }
  function isWeekend(iso) {
    const day = new Date(`${iso}T12:00:00`).getDay();
    return day === 0 || day === 6;
  }
  function daysBetween(a, b) {
    return Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
  }
  function canTrain(row) {
    if (!row.date || !row.equipment) return false;
    if (row.constraint === 'No training' || row.equipment === 'No gym') return false;
    if (row.shift === 'AL' && !String(row.note).toLowerCase().includes('train')) return false;
    return true;
  }
  function score(row, session) {
    if (!canTrain(row)) return -999;
    let v = 0;
    if (row.constraint === 'Must train early') v += 8;
    if (['Day', 'Off', 'SPA', 'CADRE'].includes(row.shift)) v += 5;
    if (['Mid', 'Paeds Mid', 'Late'].includes(row.shift)) v += 4;
    if (row.shift === 'On-call') v += session === 'Lower + Core' ? 1 : 3;
    if (isWeekend(row.date)) v += 3;
    if (row.equipment === 'Full gym') v += 4;
    if (row.equipment === 'Home dumbbells + bench') v += session === 'Lower + Core' ? 0 : 2;
    if (row.equipment === 'Hotel gym') v += 1;
    if (row.equipment === 'Cardio/swim only') v += session === 'Cardio/Swim' ? 10 : -30;
    if (row.constraint === 'Cardio/swim only') v += session === 'Cardio/Swim' ? 10 : -30;
    if (row.constraint === 'Travel/social') v -= 7;
    return v;
  }
  function generatePlan(rows) {
    const planned = rows.map((row) => ({ ...row, session: 'Rest / flexible', warning: '' }));
    const weeks = {};
    planned.forEach((row, index) => {
      const date = new Date(`${row.date}T12:00:00`);
      const key = toIsoDate(addDays(date, -((date.getDay() + 6) % 7)));
      weeks[key] = weeks[key] || [];
      weeks[key].push({ row, index });
    });
    Object.entries(weeks).forEach(([weekKey, week]) => {
      const used = new Set();
      const placed = [];
      const configured = week.some(({ row }) => row.shift || row.equipment || row.constraint || row.note);
      LIFTS.forEach((session) => {
        let best = null;
        let bestScore = -999;
        week.forEach((candidate) => {
          const { row, index } = candidate;
          if (used.has(index) || !canTrain(row)) return;
          if (row.equipment === 'Cardio/swim only' || row.constraint === 'Cardio/swim only') return;
          let s = score(row, session);
          placed.forEach((p) => {
            if (Math.abs(daysBetween(p.date, row.date)) === 1 && ARM_HEAVY.has(p.session) && ARM_HEAVY.has(session)) s -= 5;
          });
          if (session === 'Lower + Core' && row.shift === 'On-call') s -= 4;
          if (s > bestScore) { bestScore = s; best = candidate; }
        });
        if (best && bestScore > -50) {
          planned[best.index].session = session;
          used.add(best.index);
          placed.push({ session, date: best.row.date });
        }
      });
      let cardioBest = null;
      let cardioScore = -999;
      week.forEach((candidate) => {
        const { row, index } = candidate;
        if (used.has(index) || !canTrain(row) || row.equipment === 'No gym') return;
        const s = score(row, 'Cardio/Swim');
        if (s > cardioScore) { cardioScore = s; cardioBest = candidate; }
      });
      if (cardioBest && cardioScore > -50) planned[cardioBest.index].session = 'Cardio/Swim';
      const liftCount = week.filter(({ index }) => LIFTS.includes(planned[index].session)).length;
      const cardioCount = week.filter(({ index }) => planned[index].session === 'Cardio/Swim').length;
      week.forEach(({ row, index }) => {
        const warnings = [];
        if (row.shift === 'AL') warnings.push('AL needs gym/travel/social clarification before final scheduling.');
        if (row.shift === 'On-call' && planned[index].session !== 'Rest / flexible') warnings.push('On-call: train before shift; reduce slightly only if genuinely flat.');
        if (row.constraint === 'Travel/social') warnings.push('Social/travel constraint: keep expectations realistic.');
        if (planned[index].session === 'Lower + Core' && row.shift === 'On-call') warnings.push('Lower day on on-call is not ideal; acceptable only if scheduling is tight.');
        if (index === week[0].index && configured) {
          if (liftCount < 4) warnings.push(`Week starting ${formatDate(weekKey)} fits only ${liftCount}/4 main lifts.`);
          if (cardioCount < 1) warnings.push('No cardio/swim fitted this week.');
        }
        planned[index].warning = warnings.join(' ');
      });
    });
    return planned;
  }
  function strictDietForDay(i) {
    const days = [
      { label: 'Chicken + turkey strict day', kcal: 1780, protein: 204, meals: ['High-protein yoghurt 450g, raspberries 100g, oats 25g, flaxseed 10g', 'Chicken breast 220g raw, cooked basmati rice 100g, green veg 300g', 'Lidl protein bar x1, apple x1', 'Turkey mince 250g raw, passata 200g, green veg 300g, olive oil 10g'] },
      { label: 'Chicken + salmon control day', kcal: 1834, protein: 177, meals: ['High-protein yoghurt 450g, raspberries 100g, oats 25g, flaxseed 10g', 'Chicken breast 220g raw, cooked basmati rice 125g, salad 300g', 'High-protein pudding x1, apple x1', 'Salmon 120g raw, potatoes 300g raw, green veg 400g, olive oil 5g'] },
      { label: 'Higher-protein cod day', kcal: 1884, protein: 208, meals: ['High-protein yoghurt 450g, raspberries 100g, oats 35g, flaxseed 10g', 'Chicken breast 240g raw, cooked basmati rice 100g, green veg 300g', 'Lidl protein bar x1, apple x1', 'Cod fillets 250g pack, potatoes 100g raw, green veg 400g, olive oil 20g'] },
      { label: 'On-call compatible strict day', kcal: 1839, protein: 204, meals: ['High-protein yoghurt 450g, raspberries 100g, oats 20g, flaxseed 10g', 'Chicken breast 220g raw, cooked basmati rice 100g, green veg 300g', 'Turkey mince 250g raw, passata 200g, potatoes 150g raw, green veg 300g, olive oil 10g', 'High-protein pudding x1, apple x1'] },
      { label: 'Post-shift high-protein day', kcal: 1886, protein: 215, meals: ['High-protein yoghurt 300g, banana x1', 'Eggs x2, chicken breast 150g raw, potatoes 150g raw, green veg 200g', 'Chicken breast 220g raw, cooked basmati rice 100g, green veg 300g', 'Cod fillets 250g pack, potatoes 150g raw, green veg 400g, olive oil 20g'] },
    ];
    return days[i % days.length];
  }
  function generateDiet(rows) {
    let weekday = 0;
    return rows.map((row) => {
      if (isWeekend(row.date)) return { date: row.date, type: 'Weekend protein-protection only', kcal: null, protein: null, meals: ['No formal weekend meal plan', 'Protect protein early', 'Keep flexibility reasonable'] };
      const day = strictDietForDay(weekday++);
      return { date: row.date, ...day, type: day.label };
    });
  }
  function gramsAfter(text, label) { const match = text.match(new RegExp(`${label}\\s*(\\d+)g`, 'i')); return match ? Number(match[1]) : 0; }
  function countAfter(text, label) { const match = text.match(new RegExp(`${label}\\s*x(\\d+)`, 'i')); return match ? Number(match[1]) : 0; }
  function formatG(g) { if (!g) return '0g'; return g < 1000 ? `${g}g` : `${(g / 1000).toFixed(g % 1000 === 0 ? 0 : 2)}kg`; }
  function shoppingList(diet) {
    const t = { yoghurt: 0, raspberries: 0, oats: 0, flaxseed: 0, chicken: 0, cookedRice: 0, greenVeg: 0, salad: 0, bars: 0, apples: 0, turkey: 0, passata: 0, oliveOil: 0, puddings: 0, salmon: 0, potatoes: 0, cod: 0, bananas: 0, eggs: 0 };
    diet.filter((d) => d.kcal).forEach((day) => day.meals.forEach((meal) => {
      const x = meal.toLowerCase();
      t.yoghurt += gramsAfter(x, 'yoghurt'); t.raspberries += gramsAfter(x, 'raspberries'); t.oats += gramsAfter(x, 'oats'); t.flaxseed += gramsAfter(x, 'flaxseed');
      t.chicken += gramsAfter(x, 'chicken breast'); t.cookedRice += gramsAfter(x, 'cooked basmati rice'); t.greenVeg += gramsAfter(x, 'green veg'); t.salad += gramsAfter(x, 'salad');
      t.turkey += gramsAfter(x, 'turkey mince'); t.passata += gramsAfter(x, 'passata'); t.oliveOil += gramsAfter(x, 'olive oil'); t.salmon += gramsAfter(x, 'salmon');
      t.potatoes += gramsAfter(x, 'potatoes'); t.cod += gramsAfter(x, 'cod fillets'); t.eggs += countAfter(x, 'eggs'); t.bananas += countAfter(x, 'banana'); t.apples += countAfter(x, 'apple');
      if (x.includes('protein bar')) t.bars += 1;
      if (x.includes('high-protein pudding')) t.puddings += 1;
    }));
    const list = [];
    const add = (item, amount, note, show = true) => { if (show) list.push([item, amount, note]); };
    add('Planned weekday diet days', `${diet.filter((d) => d.kcal).length} days`, 'Calculated from generated weekday diet only; weekends are protein-protection rules.');
    add('Milbona High Protein Greek Style Yoghurt', formatG(t.yoghurt), 'Exact planned amount; buy enough tubs to cover this.', t.yoghurt > 0);
    add('Frozen raspberries', formatG(t.raspberries), 'Exact planned amount.', t.raspberries > 0);
    add('Crownfield oats', formatG(t.oats), 'Exact planned amount; measure portions.', t.oats > 0);
    add('Alesto milled flaxseed', formatG(t.flaxseed), 'Exact planned amount; small measured portions only.', t.flaxseed > 0);
    add('Birchwood chicken breast', formatG(t.chicken), 'Raw planned weight.', t.chicken > 0);
    add('Cooked basmati rice', formatG(t.cookedRice), 'Cooked weight required by plan; buy dry rice bag and weigh portions cooked.', t.cookedRice > 0);
    add('Low-carb green veg', formatG(t.greenVeg), 'Broccoli, green beans, spinach, courgette, cabbage, cauliflower or mushrooms.', t.greenVeg > 0);
    add('Salad', formatG(t.salad), 'Planned salad quantity.', t.salad > 0);
    add('Lidl High Protein Bars', `${t.bars} bars`, 'Variant dependent; check calories/protein.', t.bars > 0);
    add('Apples', `${t.apples} apples`, 'Snack fruit.', t.apples > 0);
    add('Lean turkey mince 7%', formatG(t.turkey), 'Raw planned weight.', t.turkey > 0);
    add('Passata', formatG(t.passata), 'Planned amount; check added sugar/oil.', t.passata > 0);
    add('Olive oil', formatG(t.oliveOil), 'Planned amount; measure on scales, no free-pouring.', t.oliveOil > 0);
    add('Milbona High Protein Pudding', `${t.puddings} pots`, 'Flavour affects exact macros.', t.puddings > 0);
    add('Salmon fillet', formatG(t.salmon), 'Raw planned weight.', t.salmon > 0);
    add('Potatoes', formatG(t.potatoes), 'Raw planned weight before cooking.', t.potatoes > 0);
    add('Lighthouse Bay cod fillets', formatG(t.cod), 'Planned pack/fillet weight; verify pack macros.', t.cod > 0);
    add('Bananas', `${t.bananas} bananas`, 'Training/post-shift carb option.', t.bananas > 0);
    add('Eggs', `${t.eggs} eggs`, 'Planned quantity.', t.eggs > 0);
    return list;
  }
  function exportText(plan, diet, shop, variances) {
    const calendar = plan.map((r) => `${formatDate(r.date)} | ${r.shift || 'Blank/free'} | ${r.equipment || 'No equipment selected'} | ${r.session}${r.warning ? ` | Warning: ${r.warning}` : ''}`).join('\n');
    const dietText = diet.map((d) => d.kcal ? `${formatDate(d.date)} | ${d.type} | ${d.kcal} kcal | ${d.protein}g protein\n${d.meals.map((m, i) => `  Meal ${i + 1}: ${m}`).join('\n')}` : `${formatDate(d.date)} | Weekend: protein-protection only`).join('\n\n');
    const shoppingText = shop.map((s) => `- ${s[0]}: ${s[1]} (${s[2]})`).join('\n');
    const varianceText = variances.length ? variances.map((v) => `- ${v.date || 'No date'} | ${v.type} | planned: ${v.planned || 'n/a'} | actual: ${v.actual || 'n/a'} | impact: ${v.impact} | notes: ${v.notes || ''}`).join('\n') : 'No variance logged.';
    return `THE TRANSFORMATION ENGINE v1.4 - PROGRAMME EXPORT\n\nCALENDAR\n${calendar}\n\nDIET\n${dietText}\n\nSHOPPING LIST\n${shoppingText}\n\nVARIANCE FROM PLAN\n${varianceText}`;
  }
  function weeklyReportText(plan, variances) {
    const calendar = plan.map((r) => `${formatDate(r.date)} | ${r.shift || 'Blank/free'} | ${r.equipment || 'No equipment selected'} | planned: ${r.session}${r.warning ? ` | warning: ${r.warning}` : ''}`).join('\n');
    const varianceText = variances.length ? variances.map((v) => `- ${v.date || 'No date'} | ${v.type} | planned: ${v.planned || 'n/a'} | actual: ${v.actual || 'n/a'} | impact: ${v.impact} | notes: ${v.notes || ''}`).join('\n') : 'No variance logged.';
    return `TRANSFORMATION ENGINE WEEKLY REPORT FOR CHATGPT\n\nUse this alongside Samsung/body-composition screenshots uploaded in the project chat. Diet is assumed to follow the strict weekday Lidl framework unless logged as variance.\n\nPLANNED CALENDAR\n${calendar}\n\nVARIANCE FROM PLAN\n${varianceText}\n\nINTERPRETATION REQUEST\n- Assess whether the week stayed compatible with the current cut/physique target\n- Identify whether missed/swapped sessions need rescheduling\n- Identify whether logged diet or social variance threatens the weekday-strict/weekend-flexible model\n- Recommend any next-week adjustment if needed`;
  }
  function csvCalendarText(plan) {
    const rows = [['Date', 'Day', 'Shift', 'Equipment', 'Constraint', 'Session', 'Warning', 'Note']];
    plan.forEach((r) => rows.push([r.date, formatDate(r.date), r.shift, r.equipment, r.constraint, r.session, r.warning, r.note]));
    return rows.map((row) => row.map((cell) => `"${String(cell || '').replaceAll('"', '""')}"`).join(',')).join('\n');
  }
  function parseRotaText(text, rows) {
    const merged = [...rows];
    text.split(/\n+/).map((line) => line.trim()).filter(Boolean).forEach((line) => {
      const match = line.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
      if (!match) return;
      let iso = match[1];
      if (!/^\d{4}-/.test(iso)) {
        const p = iso.split(/[\/\-]/).map(Number);
        iso = `${p[2] < 100 ? 2000 + p[2] : p[2]}-${String(p[1]).padStart(2, '0')}-${String(p[0]).padStart(2, '0')}`;
      }
      const lower = line.toLowerCase();
      let shift = 'Off';
      if (lower.includes('paeds')) shift = 'Paeds Mid';
      else if (lower.includes('on-call') || lower.includes('on call')) shift = 'On-call';
      else if (lower.includes('cadre')) shift = 'CADRE';
      else if (lower.includes('spa')) shift = 'SPA';
      else if (lower.includes('late')) shift = 'Late';
      else if (lower.includes('mid')) shift = 'Mid';
      else if (lower.includes('day')) shift = 'Day';
      else if (lower.includes('annual leave') || /\bal\b/.test(lower)) shift = 'AL';
      const parsed = { date: iso, shift, equipment: '', constraint: lower.includes('swim') ? 'Cardio/swim only' : '', note: line.replace(match[0], '').trim() };
      const index = merged.findIndex((r) => r.date === iso);
      if (index >= 0) merged[index] = { ...merged[index], ...parsed };
      else merged.push(parsed);
    });
    return merged.sort((a, b) => a.date.localeCompare(b.date));
  }
  function tailoredExercise(item, mode) {
    if (mode === 'fatigue') return { ...item, prescription: item.optional || item.finisher ? 'Omit if flat' : `${item.prescription}; reduce 1 set or 10-15% load`, notes: `${item.notes} Fatigue mode: preserve movement quality and avoid grinding reps.` };
    if (mode === 'home') return { ...item, name: item.home, notes: `${item.notes} Home mode: dumbbells + bench substitution.` };
    if (mode === 'hotel') return { ...item, name: item.hotel, notes: `${item.notes} Hotel mode: use closest available machine/cable/DB option.` };
    return item;
  }
  function statusClass(session) {
    if (session === 'Cardio/Swim') return 'session cardio';
    if (session === 'Lower + Core') return 'session lower';
    if (session === 'Rest / flexible') return 'session rest';
    return 'session lift';
  }
  function impactClass(impact) {
    if (impact === 'Helpful') return 'good';
    if (impact === 'Major issue') return 'bad';
    if (impact === 'Moderate issue') return 'warn';
    if (impact === 'Minor issue') return 'minor';
    return 'neutral';
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[char]));
  }
  function optionList(options, selected, placeholder) {
    return options.map((option) => `<option value="${escapeHtml(option)}" ${option === selected ? 'selected' : ''}>${escapeHtml(option || placeholder)}</option>`).join('');
  }
  function render() {
    const plan = generatePlan(state.rows);
    const diet = generateDiet(state.rows);
    const shop = shoppingList(diet);
    const exportString = exportText(plan, diet, shop, state.variances);
    const weeklyReport = weeklyReportText(plan, state.variances);
    const csvText = csvCalendarText(plan);
    const weekdayDiet = diet.filter((d) => d.kcal);
    const stats = {
      lifts: plan.filter((r) => LIFTS.includes(r.session)).length,
      cardio: plan.filter((r) => r.session === 'Cardio/Swim').length,
      kcal: Math.round(weekdayDiet.reduce((sum, d) => sum + d.kcal, 0) / Math.max(1, weekdayDiet.length)),
      protein: Math.round(weekdayDiet.reduce((sum, d) => sum + d.protein, 0) / Math.max(1, weekdayDiet.length)),
      warnings: plan.filter((r) => r.warning).length,
    };

    document.getElementById('app').innerHTML = `
      <main class="shell">
        <section class="hero card">
          <div>
            <div class="eyebrow">Fitness Programme</div>
            <h1>The Transformation Engine</h1>
            <p>Generate the training calendar, strict weekday diet, shopping list, variance log and export text.</p>
          </div>
          <div class="hero-actions">
            <button data-action="save" class="button light">Save locally</button>
            <button data-action="reset" class="button outline">Reset blank</button>
          </div>
        </section>
        ${state.notice ? `<div class="notice">${escapeHtml(state.notice)}</div>` : ''}
        <section class="stats">
          <div class="stat dark"><span>Planned lifts</span><strong>${stats.lifts}</strong></div>
          <div class="stat blue"><span>Cardio/swim</span><strong>${stats.cardio}</strong></div>
          <div class="stat green"><span>Weekday diet avg</span><strong>${stats.kcal} kcal</strong><em>${stats.protein}g protein</em></div>
          <div class="stat ${stats.warnings ? 'amber' : ''}"><span>Warnings</span><strong>${stats.warnings}</strong></div>
        </section>
        <nav class="tabs">
          ${['calendar', 'workouts', 'diet', 'shopping', 'variance', 'export', 'settings'].map((tab) => `<button class="tab ${state.tab === tab ? 'active' : ''}" data-tab="${tab}">${tabLabel(tab)}</button>`).join('')}
        </nav>
        <section>${renderTab(plan, diet, shop, exportString, weeklyReport, csvText)}</section>
      </main>`;
  }
  function tabLabel(tab) {
    return { calendar: 'Calendar', workouts: 'Workouts', diet: 'Diet', shopping: 'Shopping', variance: 'Variance log', export: 'Export', settings: 'Settings' }[tab];
  }
  function renderTab(plan, diet, shop, exportString, weeklyReport, csvText) {
    if (state.tab === 'calendar') return renderCalendar(plan);
    if (state.tab === 'workouts') return renderWorkouts();
    if (state.tab === 'diet') return renderDiet(diet);
    if (state.tab === 'shopping') return renderShopping(shop);
    if (state.tab === 'variance') return renderVariance(weeklyReport);
    if (state.tab === 'export') return renderExport(exportString, csvText);
    return renderSettings();
  }
  function renderCalendar(plan) {
    return `
      <div class="section-title"><span>Transformation Engine</span><h2>Calendar input</h2><p>Defaults to 2 blank weeks starting tomorrow. Select shift and equipment to generate sessions.</p></div>
      <div class="card block">
        <h3>Paste rota text</h3>
        <p class="muted">Optional. The manual table remains the source of truth.</p>
        <textarea id="rotaText" class="textarea small" placeholder="Example: 2026-06-01 Day">${escapeHtml(state.rotaText)}</textarea>
        <button class="button dark" data-action="parse-rota">Parse into calendar table</button>
      </div>
      <div class="card block">
        <div class="row-between"><div><h3>Generated calendar</h3><p class="muted">Sessions update automatically from the selections below.</p></div><button class="button secondary" data-action="add-week">Add week</button></div>
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Shift</th><th>Equipment</th><th>Constraint</th><th>Note</th><th>Generated session</th></tr></thead><tbody>
          ${plan.map((row, index) => `
            <tr>
              <td><input type="date" data-row="${index}" data-field="date" value="${escapeHtml(row.date)}"><small>${formatDate(row.date)}</small></td>
              <td><select data-row="${index}" data-field="shift">${optionList(SHIFTS, row.shift, 'Select shift')}</select></td>
              <td><select data-row="${index}" data-field="equipment">${optionList(EQUIPMENT, row.equipment, 'Select equipment')}</select></td>
              <td><select data-row="${index}" data-field="constraint">${optionList(CONSTRAINTS, row.constraint, 'None')}</select></td>
              <td><input data-row="${index}" data-field="note" value="${escapeHtml(row.note)}"></td>
              <td><button class="${statusClass(row.session)}" data-action="open-workout" data-session="${escapeHtml(row.session)}"><strong>${escapeHtml(row.session)}</strong>${row.warning ? `<small>${escapeHtml(row.warning)}</small>` : ''}</button></td>
            </tr>`).join('')}
        </tbody></table></div>
      </div>`;
  }
  function renderWorkouts() {
    const exercises = WORKOUTS[state.selectedWorkout].exercises
      .filter((item) => state.includeOptional || !item.optional)
      .filter((item) => state.includeFinishers || !item.finisher)
      .map((item) => tailoredExercise(item, state.workoutMode));
    return `
      <div class="section-title"><span>Transformation Engine</span><h2>Workout templates</h2><p>Tailor the displayed version without changing the base programme.</p></div>
      <div class="workout-grid">
        <div class="card block"><h3>Sessions</h3>${Object.keys(WORKOUTS).map((name) => `<button class="side-button ${state.selectedWorkout === name ? 'selected' : ''}" data-workout="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('')}</div>
        <div class="card block">
          <div class="row-between"><div><h3>${escapeHtml(state.selectedWorkout)}</h3><p class="muted">${escapeHtml(WORKOUTS[state.selectedWorkout].purpose)}</p></div><select id="workoutMode">${optionList(['full', 'fatigue', 'home', 'hotel'], state.workoutMode, '')}</select></div>
          <div class="toggle-grid"><label><input type="checkbox" id="includeOptional" ${state.includeOptional ? 'checked' : ''}> Show optional exercises</label><label><input type="checkbox" id="includeFinishers" ${state.includeFinishers ? 'checked' : ''}> Show finishers</label></div>
          <div class="exercise-list">${exercises.map((item) => `<article class="exercise"><div><h4>${escapeHtml(item.name)}</h4><p>${escapeHtml(item.notes)}</p></div><strong>${escapeHtml(item.prescription)}</strong>${item.optional || item.finisher ? `<span>${item.finisher ? 'Finisher' : 'Optional'}</span>` : ''}</article>`).join('')}</div>
        </div>
      </div>`;
  }
  function renderDiet(diet) {
    return `<div class="section-title"><span>Transformation Engine</span><h2>Diet plan</h2><p>Strict weekday framework with weekend protein-protection rules.</p></div><div class="card-grid">${diet.map((day) => `<article class="card block"><div class="row-between"><div><h3>${formatDate(day.date)}</h3><p class="muted">${escapeHtml(day.type)}</p></div>${day.kcal ? `<div class="macro"><strong>${day.kcal} kcal</strong><span>${day.protein}g protein</span></div>` : '<span class="pill">No formal plan</span>'}</div>${day.meals.map((meal) => `<div class="meal">${escapeHtml(meal)}</div>`).join('')}</article>`).join('')}</div>`;
  }
  function renderShopping(shop) {
    return `<div class="section-title"><span>Transformation Engine</span><h2>Shopping list</h2><p>Calculated from the generated weekday diet period.</p></div><div class="card block list">${shop.map(([item, amount, note]) => `<div><strong>${escapeHtml(item)}</strong><b>${escapeHtml(amount)}</b><span>${escapeHtml(note)}</span></div>`).join('')}</div>`;
  }
  function renderVariance(weeklyReport) {
    return `<div class="section-title"><span>Transformation Engine</span><h2>Variance log</h2><p>Record deviations and copy a lean weekly report into ChatGPT.</p></div><div class="two-col"><div class="card block"><div class="row-between"><h3>Variance from plan</h3><button class="button secondary" data-action="add-variance">Add</button></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Planned</th><th>Actual</th><th>Impact</th><th>Notes</th></tr></thead><tbody>${state.variances.map((v, index) => `<tr><td><input type="date" data-var="${index}" data-field="date" value="${escapeHtml(v.date)}"></td><td><select data-var="${index}" data-field="type">${optionList(VARIANCE_TYPES, v.type, 'Other')}</select></td><td><input data-var="${index}" data-field="planned" value="${escapeHtml(v.planned)}"></td><td><input data-var="${index}" data-field="actual" value="${escapeHtml(v.actual)}"></td><td><select class="${impactClass(v.impact)}" data-var="${index}" data-field="impact">${optionList(IMPACTS, v.impact, '')}</select></td><td><input data-var="${index}" data-field="notes" value="${escapeHtml(v.notes)}"></td></tr>`).join('')}</tbody></table></div></div><div class="card block"><h3>Weekly report for ChatGPT</h3><p class="muted">Calendar and variance only. Paste with screenshots in the project chat.</p><button class="button dark" data-copy="weekly">Copy weekly report</button><textarea class="textarea" readonly>${escapeHtml(weeklyReport)}</textarea></div></div>`;
  }
  function renderExport(exportString, csvText) {
    return `<div class="section-title"><span>Transformation Engine</span><h2>Exports</h2><p>Programme output for review and CSV for your master calendar app.</p></div><div class="two-col"><div class="card block"><div class="row-between"><h3>Programme export</h3><button class="button dark" data-copy="programme">Copy</button></div><textarea class="textarea" readonly>${escapeHtml(exportString)}</textarea></div><div class="card block"><div class="row-between"><h3>CSV calendar export</h3><button class="button dark" data-copy="csv">Copy CSV</button></div><textarea class="textarea" readonly>${escapeHtml(csvText)}</textarea></div></div>`;
  }
  function renderSettings() {
    return `<div class="section-title"><span>Transformation Engine</span><h2>Settings</h2><p>Stable assumptions used by the app.</p></div><div class="card block"><h3>Model assumptions</h3><p class="muted">The target physique is treated as constant and is deliberately not included in exports. The app generates the plan and logs variance; the project chat interprets screenshots and decisions.</p></div>`;
  }
  function saveLocal() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows: state.rows, variances: state.variances }));
    state.notice = 'Saved locally in this browser.';
    render();
  }
  function loadLocal() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(saved.rows)) state.rows = saved.rows;
      if (Array.isArray(saved.variances)) state.variances = saved.variances;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  function resetBlank() {
    state.rows = makeBlankRows();
    state.variances = [];
    state.rotaText = '';
    state.notice = 'Blank 2-week block starting tomorrow restored.';
    render();
  }
  function copyText(kind) {
    const plan = generatePlan(state.rows);
    const diet = generateDiet(state.rows);
    const shop = shoppingList(diet);
    const text = kind === 'csv' ? csvCalendarText(plan) : kind === 'weekly' ? weeklyReportText(plan, state.variances) : exportText(plan, diet, shop, state.variances);
    navigator.clipboard?.writeText(text);
    state.notice = `${kind === 'csv' ? 'CSV calendar' : kind === 'weekly' ? 'Weekly report' : 'Programme export'} copied.`;
    render();
  }
  function runSelfTests() {
    const testRows = makeBlankRows('2026-06-01', 7).map((row) => ({ ...row, shift: 'Off', equipment: 'Full gym' }));
    const testPlan = generatePlan(testRows);
    console.assert(testPlan.length === 7, 'Planner should preserve row count');
    console.assert(testPlan.some((row) => row.session === 'Upper Push'), 'Planner should schedule Upper Push');
    console.assert(shoppingList(generateDiet(testRows)).length > 0, 'Shopping list should generate');
    console.assert(csvCalendarText(testPlan).startsWith('"Date","Day"'), 'CSV header should be present');
    console.assert(parseRotaText('2026-06-01 Day', []).some((row) => row.shift === 'Day'), 'Rota parser should parse Day');
    console.assert(tailoredExercise(WORKOUTS['Upper Push'].exercises[0], 'home').name === 'Incline DB Press', 'Home substitution should work');
    console.assert(WORKOUTS['Cardio/Swim'].exercises.length === 3, 'Cardio/Swim should have three parts');
  }

  document.addEventListener('input', (event) => {
    const el = event.target;
    if (el.id === 'rotaText') state.rotaText = el.value;
    if (el.dataset.row) state.rows[Number(el.dataset.row)][el.dataset.field] = el.value;
    if (el.dataset.var) state.variances[Number(el.dataset.var)][el.dataset.field] = el.value;
    if (el.id === 'workoutMode') { state.workoutMode = el.value; render(); }
    if (el.id === 'includeOptional') { state.includeOptional = el.checked; render(); }
    if (el.id === 'includeFinishers') { state.includeFinishers = el.checked; render(); }
  });
  document.addEventListener('click', (event) => {
    const tabButton = event.target.closest('[data-tab]');
    if (tabButton) { state.tab = tabButton.dataset.tab; render(); return; }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'save') saveLocal();
    if (action === 'reset') resetBlank();
    if (action === 'add-week') { const last = state.rows[state.rows.length - 1]?.date || tomorrowIso(); state.rows.push(...makeBlankRows(toIsoDate(addDays(new Date(`${last}T12:00:00`), 1)), 7)); render(); }
    if (action === 'parse-rota') { state.rows = parseRotaText(state.rotaText, state.rows); state.notice = 'Rota text parsed into the manual table. Check it before relying on it.'; render(); }
    if (action === 'add-variance') { state.variances.push({ date: '', type: 'Other', planned: '', actual: '', impact: 'Neutral', notes: '' }); render(); }
    if (action === 'open-workout') { const session = event.target.closest('[data-session]')?.dataset.session; if (WORKOUTS[session]) { state.selectedWorkout = session; state.tab = 'workouts'; render(); } }
    const workoutButton = event.target.closest('[data-workout]');
    if (workoutButton) { state.selectedWorkout = workoutButton.dataset.workout; render(); }
    const copyButton = event.target.closest('[data-copy]');
    if (copyButton) copyText(copyButton.dataset.copy);
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  runSelfTests();
  loadLocal();
  render();
})();
