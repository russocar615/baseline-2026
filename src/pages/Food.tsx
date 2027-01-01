import { useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import {
  Candy,
  Check,
  Droplet,
  Drumstick,
  Flame,
  Plus,
  ShoppingBasket,
  TrendingUp,
  UtensilsCrossed,
  Wheat,
  X,
} from 'lucide-react';
import FillGauge from '../components/FillGauge';
import { Segmented } from '../components/ui';
import { useLocalStorage } from '../hooks';
import {
  CALORIE_GOAL,
  CARBS_GOAL,
  DEFAULT_GROCERIES,
  DEFAULT_PANTRY,
  MEALS,
  PROTEIN_GOAL,
  SUGAR_GOAL,
  WATER_GOAL,
  WEEK_KCAL,
  dayTotals,
  entryFoodName,
  entryFoodServing,
  entryNutrition,
  generateMealIdeas,
  mealTotals,
  type FoodDay,
  type FoodEntry,
  type GroceryItem,
  type MealId,
  type PantryItem,
  type PantryRecipe,
} from '../data';
import LogSection from './Log';

const MEAL_TONE: Record<MealId, string> = {
  breakfast: 'gold',
  lunch: 'mint',
  dinner: 'lilac',
  snacks: 'peach',
};

function defaultMeal(): MealId {
  const hour = new Date().getHours();
  if (hour < 10) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snacks';
}

function fmt(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

function num(value: string): number {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

type FoodForm = {
  name: string;
  serving: string;
  meal: MealId;
  qty: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  sugar: string;
  water: string;
};

const EMPTY_FORM: Omit<FoodForm, 'meal'> = {
  name: '',
  serving: '1 serving',
  qty: '1',
  kcal: '',
  protein: '',
  carbs: '',
  fat: '',
  sugar: '',
  water: '',
};

export default function FoodPage({
  day,
  setDay,
}: {
  day: FoodDay;
  setDay: Dispatch<SetStateAction<FoodDay>>;
}) {
  const [tab, setTab] = useState<'food' | 'log'>('food');
  const [activeMeal, setActiveMeal] = useState<MealId>(defaultMeal);
  const [groceries, setGroceries] = useLocalStorage<GroceryItem[]>('baseline.groceries.v1', DEFAULT_GROCERIES);
  const [pantry, setPantry] = useLocalStorage<PantryItem[]>('baseline.pantry.v1', DEFAULT_PANTRY);
  const [newItem, setNewItem] = useState('');
  const [newPantry, setNewPantry] = useState('');
  const [form, setForm] = useState<FoodForm>({ ...EMPTY_FORM, meal: defaultMeal() });
  const [formMsg, setFormMsg] = useState('');

  const totals = dayTotals(day);
  const activeMeta = MEALS.find((meal) => meal.id === activeMeal) ?? MEALS[0];
  const activeLabel = activeMeta.label.toLowerCase();
  const activeTotal = mealTotals(day, activeMeal);
  const activeItems = day.entries.filter((entry) => entry.meal === activeMeal);

  const week = WEEK_KCAL.map((item) => (item.today ? { ...item, value: totals.kcal } : item));
  const weekMax = Math.max(CALORIE_GOAL, ...week.map((item) => item.value)) * 1.12;
  const goalPct = (CALORIE_GOAL / weekMax) * 100;
  const pastDays = week.filter((item) => !item.today);
  const weekAverage = Math.round(pastDays.reduce((sum, item) => sum + item.value, 0) / Math.max(1, pastDays.length));
  const onGoalDays = week.filter((item) => item.value > 0 && item.value <= CALORIE_GOAL).length;

  const statCards = [
    {
      key: 'kcal',
      label: 'Calories',
      icon: Flame,
      gauge: 'bowl' as const,
      value: totals.kcal,
      goal: CALORIE_GOAL,
      unit: 'kcal',
      digits: 0,
    },
    {
      key: 'protein',
      label: 'Protein',
      icon: Drumstick,
      gauge: 'shaker' as const,
      value: totals.protein,
      goal: PROTEIN_GOAL,
      unit: 'g',
      digits: 0,
    },
    {
      key: 'water',
      label: 'Water',
      icon: Droplet,
      gauge: 'glass' as const,
      value: totals.water,
      goal: WATER_GOAL,
      unit: 'oz',
      digits: 0,
    },
    {
      key: 'sugar',
      label: 'Sugars',
      icon: Candy,
      gauge: 'jar' as const,
      value: totals.sugar,
      goal: SUGAR_GOAL,
      unit: 'g',
      digits: 0,
    },
    {
      key: 'carbs',
      label: 'Carbs',
      icon: Wheat,
      gauge: 'loaf' as const,
      value: totals.carbs,
      goal: CARBS_GOAL,
      unit: 'g',
      digits: 0,
    },
  ];

  const ideas = useMemo(() => generateMealIdeas(pantry, 4), [pantry]);
  const doneGroceries = groceries.filter((item) => item.done).length;

  const removeEntry = (id: string) => {
    setDay((prev) => ({ ...prev, entries: prev.entries.filter((entry) => entry.id !== id) }));
  };

  const setField = (key: keyof FoodForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (formMsg) setFormMsg('');
  };

  const addCustomFood = (event: FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormMsg('Add a food name first.');
      return;
    }
    const qty = Math.max(0.25, Math.min(20, num(form.qty) || 1));
    const entry: FoodEntry = {
      id: `food-${Date.now()}-${day.entries.length}`,
      foodId: 'custom',
      qty,
      meal: form.meal,
      custom: {
        name,
        serving: form.serving.trim() || '1 serving',
        kcal: num(form.kcal),
        protein: num(form.protein),
        carbs: num(form.carbs),
        fat: num(form.fat),
        sugar: num(form.sugar),
        water: num(form.water),
      },
    };
    setDay((prev) => ({ ...prev, entries: [...prev.entries, entry] }));
    setActiveMeal(form.meal);
    setForm({ ...EMPTY_FORM, meal: form.meal });
    const mealLabel = (MEALS.find((meal) => meal.id === entry.meal) ?? MEALS[0]).label.toLowerCase();
    setFormMsg(`${name} added to ${mealLabel}. All cards updated.`);
  };

  const addIdea = (idea: PantryRecipe) => {
    const entry: FoodEntry = {
      id: `idea-${Date.now()}-${day.entries.length}`,
      foodId: 'recipe',
      qty: 1,
      meal: activeMeal,
      custom: {
        name: idea.name,
        serving: idea.serving,
        kcal: idea.kcal,
        protein: idea.protein,
        carbs: idea.carbs,
        fat: idea.fat,
        sugar: idea.sugar,
        water: idea.water,
      },
    };
    setDay((prev) => ({ ...prev, entries: [...prev.entries, entry] }));
    setFormMsg(`${idea.name} added to ${activeLabel}.`);
  };

  const toggleGrocery = (id: string) => {
    setGroceries(groceries.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };
  const removeGrocery = (id: string) => setGroceries(groceries.filter((item) => item.id !== id));
  const addGrocery = (event: FormEvent) => {
    event.preventDefault();
    const name = newItem.trim();
    if (!name) return;
    setGroceries([...groceries, { id: `groc-${Date.now()}`, name, aisle: 'My list', done: false }]);
    // A new grocery item is also an item you plan to have in the house.
    if (!pantry.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setPantry([...pantry, { id: `pantry-${Date.now()}`, name }]);
    }
    setNewItem('');
  };

  const addPantryItem = (event: FormEvent) => {
    event.preventDefault();
    const name = newPantry.trim();
    if (!name) return;
    if (!pantry.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setPantry([...pantry, { id: `pantry-${Date.now()}`, name }]);
    }
    setNewPantry('');
  };
  const removePantryItem = (id: string) => setPantry(pantry.filter((item) => item.id !== id));

  return (
    <div className="page food-page">
      <div className="food-tabs">
        <Segmented
          options={[
            { value: 'food', label: 'Food' },
            { value: 'log', label: 'Log' },
          ]}
          value={tab}
          onChange={setTab}
          label="Food page section"
        />
      </div>
      {tab === 'food' && (
        <div className="food-grid">
          {/* Five live nutrition cards */}
          <div className="food-stats" aria-label="Nutrition totals today">
            {statCards.map((card) => {
              const Icon = card.icon;
              const pct = Math.round((card.value / Math.max(1, card.goal)) * 100);
              const over = card.value > card.goal;
              const left = Math.max(0, card.goal - card.value);
              return (
                <section className={`card food-card food-stat-card is-${card.key}`} key={card.key} aria-label={`${card.label} today`}>
                  <div className="food-stat-head">
                    <span className={`icon-chip accent-${card.key}`}>
                      <Icon size={13} />
                    </span>
                    <span className="food-stat-name">{card.label}</span>
                    <span className={`badge ${over ? 'badge-peach' : pct >= 100 ? 'badge-lime' : 'soft-pill'}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className="food-stat-main">
                    <div className="food-stat-body">
                      <div className="food-stat-value">
                        {fmt(card.value)}
                        <small>{card.unit}</small>
                      </div>
                      <div className="food-stat-bar" aria-hidden="true">
                        <div
                          className={`food-stat-fill${over ? ' is-over' : ''}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <div className="food-stat-foot">
                        {over ? `${fmt(card.value - card.goal)} ${card.unit} over` : `${fmt(left)} ${card.unit} left`}
                        <span>of {fmt(card.goal)} goal</span>
                      </div>
                    </div>
                    <span className="food-stat-vessel" aria-hidden="true">
                      <FillGauge kind={card.gauge} pct={card.value / Math.max(1, card.goal)} over={over} />
                    </span>
                  </div>
                </section>
              );
            })}
          </div>

          <div className="food-row food-row-mid">
            {/* Add a food with full nutrition facts */}
            <section className="card food-card food-add-card" aria-label="Add a food">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-lime">
                    <Plus size={14} />
                  </span>
                  <h2>Add food</h2>
                </div>
                <span className="soft-pill">Full facts</span>
              </div>
              <form className="food-add-form" onSubmit={addCustomFood}>
                <div className="food-form-row is-two">
                  <label className="food-field">
                    <span>Food name</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(event) => setField('name', event.target.value)}
                      placeholder="e.g. Turkey sandwich"
                      autoComplete="off"
                    />
                  </label>
                  <label className="food-field">
                    <span>Serving</span>
                    <input
                      type="text"
                      value={form.serving}
                      onChange={(event) => setField('serving', event.target.value)}
                      placeholder="1 sandwich"
                      autoComplete="off"
                    />
                  </label>
                </div>
                <div className="food-form-row is-four">
                  <label className="food-field">
                    <span>Calories</span>
                    <input type="number" min="0" step="1" inputMode="decimal" value={form.kcal} onChange={(event) => setField('kcal', event.target.value)} placeholder="kcal" />
                  </label>
                  <label className="food-field">
                    <span>Protein g</span>
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={form.protein} onChange={(event) => setField('protein', event.target.value)} placeholder="g" />
                  </label>
                  <label className="food-field">
                    <span>Carbs g</span>
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={form.carbs} onChange={(event) => setField('carbs', event.target.value)} placeholder="g" />
                  </label>
                  <label className="food-field">
                    <span>Fat g</span>
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={form.fat} onChange={(event) => setField('fat', event.target.value)} placeholder="g" />
                  </label>
                </div>
                <div className="food-form-row is-four">
                  <label className="food-field">
                    <span>Sugar g</span>
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={form.sugar} onChange={(event) => setField('sugar', event.target.value)} placeholder="g" />
                  </label>
                  <label className="food-field">
                    <span>Water oz</span>
                    <input type="number" min="0" step="0.1" inputMode="decimal" value={form.water} onChange={(event) => setField('water', event.target.value)} placeholder="oz" />
                  </label>
                  <label className="food-field">
                    <span>Servings</span>
                    <input type="number" min="0.25" step="0.25" inputMode="decimal" value={form.qty} onChange={(event) => setField('qty', event.target.value)} placeholder="1" />
                  </label>
                  <label className="food-field">
                    <span>Meal</span>
                    <select value={form.meal} onChange={(event) => setField('meal', event.target.value)} aria-label="Meal">
                      {MEALS.map((meal) => (
                        <option value={meal.id} key={meal.id}>
                          {meal.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="food-form-foot">
                  <span className="food-form-msg" role="status">
                    {formMsg}
                  </span>
                  <button type="submit" className="food-add-btn">
                    <Plus size={13} strokeWidth={2.8} /> Add food
                  </button>
                </div>
              </form>
            </section>

            {/* Meals today */}
            <section className="card food-card food-meals-card" aria-label="Meals today">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-gold">
                    <UtensilsCrossed size={14} />
                  </span>
                  <h2>Meals</h2>
                </div>
                <span className="soft-pill">Today</span>
              </div>
              <div className="food-meal-tabs" role="group" aria-label="Choose a meal">
                {MEALS.map((meal) => {
                  const active = meal.id === activeMeal;
                  return (
                    <button
                      type="button"
                      key={meal.id}
                      className={`food-meal-tab tone-${MEAL_TONE[meal.id]}${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => setActiveMeal(meal.id)}
                    >
                      <span className="food-meal-name">
                        <i className="food-meal-dot" aria-hidden="true" />
                        {meal.label}
                      </span>
                      <span className="food-meal-sum">{fmt(mealTotals(day, meal.id).kcal)} kcal</span>
                    </button>
                  );
                })}
              </div>
              <ul className="food-meal-list">
                {activeItems.map((entry) => {
                  const n = entryNutrition(entry);
                  const name = entryFoodName(entry);
                  const serving = entryFoodServing(entry);
                  return (
                    <li className="food-meal-item" key={entry.id}>
                      <i className={`food-item-dot tone-${MEAL_TONE[activeMeal]}`} aria-hidden="true" />
                      <span className="food-item-copy">
                        <span className="food-item-name">
                          {entry.qty !== 1 ? `${entry.qty} × ${name}` : name}
                        </span>
                        <span className="food-item-sub">
                          {entry.qty !== 1 ? `${entry.qty} × ` : ''}
                          {serving} · {fmt(n.protein)} g protein · {fmt(n.carbs)} g carbs · {fmt(n.sugar)} g sugar · {fmt(n.water)} oz water
                        </span>
                      </span>
                      <span className="food-item-kcal">
                        {fmt(n.kcal)}
                        <small>kcal</small>
                      </span>
                      <button
                        type="button"
                        className="food-item-remove"
                        aria-label={`Remove ${name} from ${activeLabel}`}
                        onClick={() => removeEntry(entry.id)}
                      >
                        <X size={13} />
                      </button>
                    </li>
                  );
                })}
                {activeItems.length === 0 && (
                  <li className="food-meal-empty">
                    No {activeLabel} yet. Add a food on the left, or pick a meal idea below.
                  </li>
                )}
              </ul>
              <div className="food-meal-foot">
                <span>{activeMeta.label} total</span>
                <span>
                  <b>{fmt(activeTotal.kcal)} kcal</b> · {fmt(activeTotal.protein)} g protein · {fmt(activeTotal.sugar)} g sugar
                </span>
              </div>
            </section>

            {/* Pantry: what is in the house */}
            <section className="card food-card food-pantry-card" aria-label="What I have in the house">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-mint">
                    <ShoppingBasket size={14} />
                  </span>
                  <h2>In the house</h2>
                </div>
                <span className="soft-pill">{pantry.length} items</span>
              </div>
              <ul className="pantry-list">
                {pantry.map((item) => (
                  <li className="pantry-chip" key={item.id}>
                    <span>{item.name}</span>
                    <button
                      type="button"
                      className="pantry-remove"
                      aria-label={`Remove ${item.name} from what I have`}
                      onClick={() => removePantryItem(item.id)}
                    >
                      <X size={11} />
                    </button>
                  </li>
                ))}
                {pantry.length === 0 && (
                  <li className="pantry-empty">Nothing here yet. Add what you have at home.</li>
                )}
              </ul>
              <form className="task-add food-pantry-add" onSubmit={addPantryItem}>
                <Plus size={14} aria-hidden="true" />
                <input
                  type="text"
                  value={newPantry}
                  onChange={(event) => setNewPantry(event.target.value)}
                  placeholder="Add what you have (e.g. eggs, rice)…"
                  aria-label="Add an item you have in the house"
                  autoComplete="off"
                />
                {newPantry.trim() && (
                  <button type="submit" className="task-add-btn">
                    Add
                  </button>
                )}
              </form>
              <p className="pantry-note">Tap × to take an item out. Meal ideas update as the list changes.</p>
            </section>
          </div>

          <div className="food-row food-row-bot">
            {/* Meal ideas from the pantry */}
            <section className="card food-card food-ideas-card" aria-label="Meal ideas from your pantry">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-peach">
                    <Flame size={14} />
                  </span>
                  <h2>Meal ideas</h2>
                </div>
                <span className="soft-pill">From what you have · adds to {activeLabel}</span>
              </div>
              {ideas.length > 0 ? (
                <div className="idea-grid">
                  {ideas.map((idea) => {
                    const pct = Math.round(idea.match * 100);
                    const full = idea.missing.length === 0;
                    return (
                      <article className={`idea-tile${full ? ' is-full' : ''}`} key={idea.id}>
                        <div className="idea-top">
                          <span className="idea-name">{idea.name}</span>
                          <span className={`badge ${full ? 'badge-lime' : 'soft-pill'}`}>{pct}% match</span>
                        </div>
                        <p className="idea-serving">
                          {idea.serving} · {idea.kcal} kcal · {idea.protein} g protein · {idea.sugar} g sugar
                        </p>
                        <p className={`idea-have${full ? ' is-full' : ''}`}>
                          {full ? 'You have every ingredient.' : `Missing: ${idea.missing.join(', ')}`}
                        </p>
                        <button
                          type="button"
                          className="idea-btn"
                          onClick={() => addIdea(idea)}
                          aria-label={`Add ${idea.name} to ${activeLabel}`}
                        >
                          <Plus size={12} strokeWidth={2.6} /> Add to {activeLabel}
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="food-ideas-empty">
                  Add what you have in the house to get meal ideas. For example: eggs, oats, rice, yogurt.
                </p>
              )}
            </section>

            {/* Calories this week */}
            <section className="card food-card food-week-card" aria-label="Calories this week">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-mint">
                    <TrendingUp size={14} />
                  </span>
                  <h2>This week</h2>
                </div>
                <span className="soft-pill">7 days</span>
              </div>
              <div
                className="food-week-chart"
                role="img"
                aria-label={`Calories over the last 7 days. The average is ${fmt(weekAverage)} kilocalories. Today is ${fmt(totals.kcal)}.`}
              >
                <div className="food-week-goal" style={{ bottom: `${goalPct}%` }} aria-hidden="true">
                  <span>{fmt(CALORIE_GOAL)} goal</span>
                </div>
                {week.map((item, i) => (
                  <div className="food-week-col" key={`${item.day}-${i}`}>
                    <div className="food-week-track">
                      <div
                        className={`food-week-bar${item.today ? ' is-today' : ''}${
                          item.value > CALORIE_GOAL ? ' is-over' : ''
                        }`}
                        style={{ height: `${Math.max(4, Math.min(100, (item.value / weekMax) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="food-week-days" aria-hidden="true">
                {week.map((item, i) => (
                  <span className={item.today ? 'is-today' : ''} key={`${item.day}-${i}`}>
                    {item.day}
                  </span>
                ))}
              </div>
              <div className="food-week-stats">
                <div className="food-week-stat">
                  <span>6-day average</span>
                  <b>
                    {fmt(weekAverage)} <small>kcal</small>
                  </b>
                </div>
                <div className="food-week-stat">
                  <span>On goal</span>
                  <b>
                    {onGoalDays} <small>of 7 days</small>
                  </b>
                </div>
              </div>
            </section>

            {/* Grocery list */}
            <section className="card food-card food-grocery-card" aria-label="Grocery list">
              <div className="card-head">
                <div className="heading-with-icon">
                  <span className="icon-chip accent-gold">
                    <ShoppingBasket size={14} />
                  </span>
                  <h2>Grocery list</h2>
                </div>
                <span
                  className={`badge ${
                    groceries.length > 0 && doneGroceries === groceries.length ? 'badge-lime' : 'soft-pill'
                  }`}
                >
                  {doneGroceries} of {groceries.length}
                </span>
              </div>
              <ul className="groc-grid">
                {groceries.map((item) => (
                  <li className={`groc-item${item.done ? ' is-done' : ''}`} key={item.id}>
                    <button
                      type="button"
                      className="groc-check"
                      aria-pressed={item.done}
                      aria-label={`${item.done ? 'Mark as not bought' : 'Mark as bought'}: ${item.name}`}
                      onClick={() => toggleGrocery(item.id)}
                    >
                      {item.done && <Check size={11} strokeWidth={3} />}
                    </button>
                    <span className="groc-copy">
                      <span className="groc-name">{item.name}</span>
                      <span className="groc-aisle">{item.aisle}</span>
                    </span>
                    <button
                      type="button"
                      className="groc-remove"
                      aria-label={`Remove ${item.name} from the grocery list`}
                      onClick={() => removeGrocery(item.id)}
                    >
                      <X size={12} />
                    </button>
                  </li>
                ))}
                {groceries.length === 0 && (
                  <li className="groc-empty">Your list is empty. Add what you need for the week.</li>
                )}
              </ul>
              <form className="task-add food-grocery-add" onSubmit={addGrocery}>
                <Plus size={14} aria-hidden="true" />
                <input
                  type="text"
                  value={newItem}
                  onChange={(event) => setNewItem(event.target.value)}
                  placeholder="Add a grocery item…"
                  aria-label="Add a grocery item"
                  autoComplete="off"
                />
                {newItem.trim() && (
                  <button type="submit" className="task-add-btn">
                    Add
                  </button>
                )}
              </form>
            </section>
          </div>
        </div>
      )}

      {tab === 'log' && <LogSection />}
    </div>
  );
}
