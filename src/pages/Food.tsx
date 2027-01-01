import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { ArrowUp, Check, Flame, Plus, Salad, ShoppingBasket, TrendingUp, UtensilsCrossed, X } from 'lucide-react';
import { Ring } from '../components/ui';
import { useLocalStorage } from '../hooks';
import {
  CALORIE_GOAL,
  CARBS_GOAL,
  DEFAULT_GROCERIES,
  DINNER_IDEAS,
  FAT_GOAL,
  MEALS,
  PROTEIN_GOAL,
  WEEK_KCAL,
  dayTotals,
  entryNutrition,
  foodById,
  mealTotals,
  parseFoodText,
  type FoodBase,
  type FoodDay,
  type GroceryItem,
  type MealId,
} from '../data';

const MEAL_TONE: Record<MealId, string> = {
  breakfast: 'gold',
  lunch: 'mint',
  dinner: 'lilac',
  snacks: 'peach',
};

const FOOD_SUGGESTIONS = ['2 eggs and toast', 'Chicken grain bowl', 'Protein shake', 'Greek yogurt and a banana'];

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

export default function FoodPage({
  day,
  setDay,
}: {
  day: FoodDay;
  setDay: Dispatch<SetStateAction<FoodDay>>;
}) {
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [activeMeal, setActiveMeal] = useState<MealId>(defaultMeal);
  const [groceries, setGroceries] = useLocalStorage<GroceryItem[]>('baseline.groceries.v1', DEFAULT_GROCERIES);
  const [newItem, setNewItem] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const totals = dayTotals(day);
  const kcalPct = Math.round((totals.kcal / CALORIE_GOAL) * 100);
  const kcalLeft = Math.max(0, CALORIE_GOAL - totals.kcal);
  const overKcal = totals.kcal > CALORIE_GOAL;
  const activeMeta = MEALS.find((meal) => meal.id === activeMeal) ?? MEALS[0];
  const activeLabel = activeMeta.label.toLowerCase();
  const activeTotal = mealTotals(day, activeMeal);
  const activeItems = day.entries.filter((entry) => entry.meal === activeMeal);
  const dinnerIds = new Set(day.entries.filter((entry) => entry.meal === 'dinner').map((entry) => entry.foodId));

  const week = WEEK_KCAL.map((item) => (item.today ? { ...item, value: totals.kcal } : item));
  const weekMax = Math.max(CALORIE_GOAL, ...week.map((item) => item.value)) * 1.12;
  const goalPct = (CALORIE_GOAL / weekMax) * 100;
  const pastDays = week.filter((item) => !item.today);
  const weekAverage = Math.round(pastDays.reduce((sum, item) => sum + item.value, 0) / Math.max(1, pastDays.length));
  const onGoalDays = week.filter((item) => item.value > 0 && item.value <= CALORIE_GOAL).length;

  const macros = [
    { label: 'Protein', value: totals.protein, goal: PROTEIN_GOAL, tone: 'gold' },
    { label: 'Carbs', value: totals.carbs, goal: CARBS_GOAL, tone: 'mint' },
    { label: 'Fat', value: totals.fat, goal: FAT_GOAL, tone: 'peach' },
  ];

  const doneGroceries = groceries.filter((item) => item.done).length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setFeedback('Add a food first. Try “2 eggs and toast”.');
      inputRef.current?.focus();
      return;
    }
    const parsed = parseFoodText(trimmed);
    if (parsed.length === 0) {
      setFeedback('I did not find that food. Try “greek yogurt”, “chicken” or “banana”.');
      inputRef.current?.focus();
      return;
    }
    const stamp = Date.now();
    setDay((prev) => ({
      ...prev,
      entries: [
        ...prev.entries,
        ...parsed.map((item, i) => ({
          id: `food-${stamp}-${i}`,
          foodId: item.food.id,
          qty: item.qty,
          meal: activeMeal,
        })),
      ],
    }));
    const kcal = parsed.reduce((sum, item) => sum + item.food.kcal * item.qty, 0);
    const protein = parsed.reduce((sum, item) => sum + item.food.protein * item.qty, 0);
    const names = parsed.map((item) => `${item.qty} ${item.food.name.toLowerCase()}`).join(', ');
    setFeedback(`Added ${names} to ${activeLabel} · +${kcal} kcal · +${protein} g protein.`);
    setText('');
  };

  const removeEntry = (id: string, name: string) => {
    setDay((prev) => ({ ...prev, entries: prev.entries.filter((entry) => entry.id !== id) }));
    setFeedback(`Removed ${name.toLowerCase()}.`);
  };

  const addIdea = (idea: FoodBase) => {
    setDay((prev) => ({
      ...prev,
      entries: [...prev.entries, { id: `food-${Date.now()}`, foodId: idea.id, qty: 1, meal: 'dinner' }],
    }));
    setActiveMeal('dinner');
    setFeedback(`Added ${idea.name.toLowerCase()} to dinner · +${idea.kcal} kcal · +${idea.protein} g protein.`);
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
    setNewItem('');
  };

  return (
    <div className="page food-grid">
      <section className="card log-anything food-quick" aria-label="Add food">
        <form className="log-anything-form" onSubmit={submit}>
          <span className="log-anything-icon" aria-hidden="true">
            <Salad size={15} strokeWidth={2.4} />
          </span>
          <div className="log-anything-copy">
            <label className="log-anything-title" htmlFor="food-add-input">
              Add food to {activeLabel}
            </label>
            <input
              id="food-add-input"
              ref={inputRef}
              type="text"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (feedback) setFeedback('');
              }}
              placeholder="Type it how you would say it — “2 eggs and toast”."
              autoComplete="off"
            />
          </div>
          <button type="submit" className="log-anything-btn">
            <ArrowUp size={14} strokeWidth={2.6} />
            Add it
          </button>
        </form>
        <div className="log-anything-foot">
          {feedback ? (
            <p className="log-feedback" aria-live="polite">
              {feedback}
            </p>
          ) : (
            <div className="log-chips">
              <span className="log-chips-label">Try</span>
              {FOOD_SUGGESTIONS.map((suggestion) => (
                <button
                  type="button"
                  className="log-chip"
                  key={suggestion}
                  onClick={() => {
                    setText(suggestion);
                    setFeedback('');
                    inputRef.current?.focus();
                  }}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="food-row food-row-1">
        <section className="card food-card food-kcal-card" aria-label="Calories today">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-lime">
                <Flame size={14} />
              </span>
              <h2>Calories</h2>
            </div>
            <span className={`badge ${overKcal ? 'badge-peach' : 'badge-lime'}`}>{kcalPct}% of goal</span>
          </div>
          <div className="food-kcal-top">
            <div>
              <div className="food-kcal-big">
                {fmt(totals.kcal)}
                <small>kcal</small>
              </div>
              <p className="food-kcal-sub">
                {overKcal
                  ? `${fmt(totals.kcal - CALORIE_GOAL)} kcal over your ${fmt(CALORIE_GOAL)} goal`
                  : `of ${fmt(CALORIE_GOAL)} kcal · ${fmt(kcalLeft)} left`}
              </p>
            </div>
            <Ring value={kcalPct} size={70} stroke={7} from="#D9F26B" to="#6FE3C1" glow>
              <span className="dist-ring-num">
                {kcalPct}
                <small>%</small>
              </span>
            </Ring>
          </div>
          <div className="food-macros">
            {macros.map((macro) => (
              <div className="food-macro" key={macro.label}>
                <div className="food-macro-top">
                  <span className="food-macro-name">
                    <i className={`food-item-dot tone-${macro.tone}`} aria-hidden="true" />
                    {macro.label}
                  </span>
                  <span>
                    <b>{fmt(macro.value)}</b> <i>/ {macro.goal} g</i>
                  </span>
                </div>
                <div className="log-meter" aria-hidden="true">
                  <div
                    className={`log-meter-fill is-${macro.tone}`}
                    style={{ width: `${Math.min(100, Math.round((macro.value / macro.goal) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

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
              const food = foodById(entry.foodId);
              const n = entryNutrition(entry);
              return (
                <li className="food-meal-item" key={entry.id}>
                  <i className={`food-item-dot tone-${MEAL_TONE[activeMeal]}`} aria-hidden="true" />
                  <span className="food-item-copy">
                    <span className="food-item-name">
                      {entry.qty > 1 ? `${entry.qty} × ${food.name}` : food.name}
                    </span>
                    <span className="food-item-sub">
                      {entry.qty > 1 ? `${entry.qty} × ` : ''}
                      {food.serving} · {fmt(n.protein)} g protein · {fmt(n.carbs)} g carbs
                    </span>
                  </span>
                  <span className="food-item-kcal">
                    {fmt(n.kcal)}
                    <small>kcal</small>
                  </span>
                  <button
                    type="button"
                    className="food-item-remove"
                    aria-label={`Remove ${food.name} from ${activeLabel}`}
                    onClick={() => removeEntry(entry.id, food.name)}
                  >
                    <X size={13} />
                  </button>
                </li>
              );
            })}
            {activeItems.length === 0 && (
              <li className="food-meal-empty">
                No {activeLabel} yet. Add food with the bar above, or pick an idea below.
              </li>
            )}
          </ul>
          <div className="food-meal-foot">
            <span>{activeMeta.label} total</span>
            <span>
              <b>{fmt(activeTotal.kcal)} kcal</b> · {fmt(activeTotal.protein)} g protein
            </span>
          </div>
        </section>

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
      </div>

      <div className="food-row food-row-2">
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
              {doneGroceries} of {groceries.length} done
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

        <section className="card food-card food-ideas-card" aria-label="Dinner ideas">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-peach">
                <Flame size={14} />
              </span>
              <h2>Dinner ideas</h2>
            </div>
            <span className="soft-pill">{fmt(kcalLeft)} kcal left</span>
          </div>
          <div className="idea-grid">
            {DINNER_IDEAS.map((idea) => {
              const added = dinnerIds.has(idea.id);
              return (
                <article className={`idea-tile${added ? ' is-added' : ''}`} key={idea.id}>
                  <div className="idea-top">
                    <span className="idea-name">{idea.name}</span>
                    <span className="idea-kcal">
                      {fmt(idea.kcal)}
                      <small> kcal</small>
                    </span>
                  </div>
                  <p className="idea-serving">
                    {idea.serving} · {idea.protein} g protein · {idea.carbs} g carbs
                  </p>
                  <button
                    type="button"
                    className="idea-btn"
                    onClick={() => addIdea(idea)}
                    disabled={added}
                    aria-label={added ? `${idea.name} is in dinner` : `Add ${idea.name} to dinner`}
                  >
                    {added ? (
                      <>
                        <Check size={12} strokeWidth={3} /> In dinner
                      </>
                    ) : (
                      <>
                        <Plus size={12} strokeWidth={2.6} /> Add to dinner
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
