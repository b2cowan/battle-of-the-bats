'use client';
import { useState, useEffect, useMemo, useRef, useId } from 'react';
import type { BudgetCategoryWithItems, BudgetItem, PickerShelves } from '@/lib/types';
import { budgetItemTier, ITEM_TIER_LABEL } from '@/lib/coach-budget-item-tiers';
/* The two side words, read from their one home — never a local pair (see SIDE_FLOW_LABEL). */
import { SIDE_FLOW_LABEL } from '@/lib/coach-budget-manager-view';
import styles from './BudgetItemPicker.module.css';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import { Settings2 } from 'lucide-react';
/* The dialog this control can host, and the door's words — one spelling, read from the dialog. */
import BudgetItemManagerModal, { MANAGE_DOOR_LABEL } from '@/components/coaches/BudgetItemManagerModal';

/**
 * The menu's height budget. `MENU_MAX` matches `.dropdown`'s own `max-height` — stated here too
 * because the measurement has to know the cap it is capping.
 * ⚠ `MENU_MIN` is the point below which a menu stops being usable: a coach can scroll two rows,
 * they cannot use a 20px letterbox. Below this the menu takes the floor and the container scrolls.
 */
const MENU_MAX = 260;
const MENU_MIN = 132;
const MENU_GAP = 8;

/**
 * Where the menu should sit, measured from the field, in VIEWPORT coordinates.
 *
 * ⚠⚠ THE MENU HANGS OVER THE FORM — it is viewport-FIXED, so nothing an ancestor does can clip it,
 * and opening it never changes the size of the dialog it is in. **That is a standing owner ruling
 * (§80 walk, 2026-08-23)**, already carried by the recording conversation's "What happened?" menu,
 * whose stylesheet records all three attempts: absolutely-positioned was clipped by the modal's
 * scroll box; making the modal grow instead was *"rejected by the owner on sight — opening a field
 * must not change the modal's size"*; viewport-fixed is the answer that stuck.
 *
 * This control never got that fix, and a short dialog showed exactly why: on the club tab's filing
 * box the list had barely two rows of room and was cut off mid-word.
 *
 * ⚠ NO ANCESTOR OF THE FIELD MAY GAIN A `transform` OR `filter` — either one re-anchors `fixed` to
 * that element and the clipping comes straight back.
 */
function menuPlacement(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const below = window.innerHeight - r.bottom - MENU_GAP;
  const above = r.top - MENU_GAP;
  // Open downwards unless there is genuinely more room the other way.
  const up = below < Math.min(MENU_MAX, above);
  return {
    up,
    maxH: Math.max(MENU_MIN, Math.min(MENU_MAX, up ? above : below)),
    left: r.left,
    width: r.width,
    top: r.bottom + MENU_GAP,
    bottom: window.innerHeight - r.top + MENU_GAP,
  };
}

export interface BudgetItemSelection {
  categoryId: string;
  categoryName: string;
  itemId: string | null;    // null when "Misc" or a free-text custom description is used
  itemName: string;
  suggestedAmount: number | null;
  /**
   * The chosen word's `actualSource`, handed straight back so a caller that DERIVES something from
   * it does not have to look the word up again — including a word the coach just invented in this
   * control's own create panel, which the caller's `categories` prop cannot know about yet.
   *
   * ⚠ TYPED THROUGH `BudgetItem`, NOT FROM THE MONEY MODULE. This control renders on the Budget
   * Plan, the Club tab and the Org Budget; it passes the field through and never reads or interprets
   * it, so it must not import a money-domain type to name it. Same rule as `leadGroup.metaTone`
   * above — see the header note on learning a GROUP, not a DOMAIN.
   *
   * ⚠ OPTIONAL, AND THAT IS DELIBERATE. Exactly one caller reads it, and every caller builds a
   * `value` object from what it has stored, where this is not among the columns. Requiring it would
   * make four surfaces carry a field they never look at, which is how `suggestedAmount` ended up
   * being collected in five places and read in two.
   */
  actualSource?: BudgetItem['actualSource'];
}

/**
 * ONE SEARCHABLE CONTROL, THREE SURFACES (Money form P2, owner ruling 2026-08-16).
 *
 * This was two chained `<select>`s: choose a category, then choose an item under it. That shape
 * asked the coach to remember our filing system before it would show them a word — "Dome block" is
 * unreachable until you have guessed it lives under Facilities — and it made a twelve-category
 * library a two-step hunt for something they could have typed four letters of.
 *
 * ⚠⚠ THE LIST FOLLOWS THE DIRECTION, AND THAT IS A FILTER NOW, NOT A SORT (owner ruling
 * 2026-08-16, migration 246). The Expense pill offers money-out words and Income offers money-in
 * ones — full stop. This REVERSES migration 243's rule, which grouped by direction and deliberately
 * kept everything reachable both ways, and the reversal only holds because 246 made the column
 * mandatory: while club- and coach-created words were untagged, filtering would have hidden every
 * word an organization ever invented.
 *
 * ⚠⚠ THE CHOSEN ITEM IS ALWAYS OFFERED, WHICHEVER WAY IT POINTS. A saved record's own word must
 * never fall out of the list it is displayed in — a word can be moved to the other side after money
 * was filed against it, and a picker that answered "nothing selected" would let an ordinary edit
 * silently strip the item off a row and drop it into the unitemized bucket. The filter decides what
 * a coach may CHOOSE; it never decides what they have already chosen.
 *
 * ⚠ CATEGORIES ARE NEVER FILTERED, only grouped. "Tournaments" holding both its entry fees and its
 * registration revenue is the whole point of the by-activity report.
 */
interface Props {
  categories: BudgetCategoryWithItems[];
  value: BudgetItemSelection | null;
  onChange: (v: BudgetItemSelection) => void;
  /** Override the box's own hint. Added for the bill form (fold form redesign, finding 2): its
   *  label became "Filed under", so the default "Search what this is…" placeholder went back to
   *  being circular against a question the label no longer asks. Callers that keep a
   *  question-shaped label leave this unset and get the built-in hints. */
  placeholder?: string;
  /**
   * One sentence appended to the "nothing matches" state — where else to look.
   *
   * ⚠ THE CALLER'S WORDS, LAID OUT BY THE CONTROL, which is the same contract `placeholder` is
   * under and the line the retired `rowTag` hook drew: this control renders on the Budget Plan, the
   * Club tab, the Org Budget and the recording conversation, and it must not learn what any of them
   * MEAN. It knows there is a sentence; it does not know it is about fundraising.
   *
   * ⚠ ONLY ON THE EMPTY STATE, deliberately. The one caller that passes it is "Other money in",
   * whose list no longer holds the Fundraising and Sponsorship words at all — so the coach it is
   * for is the one who typed "merch" before reading the question above, and a note that showed
   * beside a full list would be advice nobody asked for on every keystroke.
   */
  emptyNote?: string;
  /**
   * A sentence for the CREATE panel about the category being filed under — where the new word will
   * report, typically. Return null for a category with nothing to say.
   *
   * ⚠⚠ A HOOK, AND THE CALLER OWNS THE WORDS — the same contract `emptyNote` and `placeholder` are
   * under, and the line the retired `rowTag` broke. This control renders on the Budget Plan, the
   * Club tab, the Org Budget and the recording conversation; its header forbids it learning a
   * DOMAIN, and the first cut of this sentence broke that rule twice over: it read `incomeSource`
   * off a category, compared it to `'typed'`, and held a hardcoded heading name of its own. It
   * knows there is a sentence; it does not know what it is about.
   *
   * ⚠ WHY A HOOK RATHER THAN A STRING, unlike `emptyNote`: the note depends on which category is
   * chosen INSIDE the create panel, and that selection is this control's own state. A caller cannot
   * compute it without the control lifting state it has no other reason to lift.
   */
  newItemNote?: (category: BudgetCategoryWithItems, direction: 'in' | 'out') => string | null;
  /** Opt the combobox into the portal's standard field ground — paper fill, strong hairline,
   *  6px radius — instead of this control's own white/r8 clothes. Added for the bill form
   *  (Add-a-bill design pass D3, owner-approved 2026-08-29): that form has ONE grounds story,
   *  and this control was one of its two deviants. Per-caller on purpose: the Budget Plan and
   *  Org Budget keep their own rendering until the money forms review rules portal-wide. */
  paperGround?: boolean;
  /**
   * Which side of the books this control is choosing for (mig 246).
   * `out` = money the team spends · `in` = money it receives. Required: every surface knows the
   * answer — the money form from its pill, the Budget Plan from the line's kind, the Org Budget
   * because it is a spending plan — and defaulting it would put the wrong words on one of them.
   */
  direction: 'in' | 'out';
  // API path for creating new items. Differs between admin and coach contexts:
  //   admin:  /api/admin/accounting/budget-categories
  //   coach:  /api/coaches/[orgSlug]/budget-items
  createItemEndpoint: string;
  // For admin route the endpoint needs [catId] in the path; for coach it's a body field.
  // Specify which pattern to use.
  createItemMode: 'admin' | 'coach';
  /** Admin mode: the org the admin routes act on. They read it from the QUERY STRING and refuse
   *  without it (the 2026-06-14 org-context hardening) — which left "Add item" answering 401 on
   *  the Org Budget form for three months. It cannot ride inside `createItemEndpoint`, because
   *  admin mode appends `/{catId}/items` to that path. Coach mode carries the org in its path. */
  adminOrgSlug?: string;
  /** Coach mode: which team owns an item created here (mig 240). An item belongs to ONE team and
   *  appears in no other team's picker, so the server requires this and refuses without it. */
  teamId?: string;
  // Coach mode only: allow creating a new top-level category inline (posts
  // { newCategoryName } to createItemEndpoint). Owner decision 2026-07-09.
  allowCreateCategory?: boolean;
  /**
   * Show the create panel's **Suggested $** field — the item's default amount for BUDGETING
   * (owner ruling 2026-09-02, §132 walk: *"what functionality does this suggested amount drive?
   * why is that there?"*).
   *
   * ⚠⚠ OPT-IN, AND THE RULE IS "ONLY WHERE THE CALLER READS IT BACK". The value does exactly one
   * thing: it pre-fills the planned amount when that item is later added to a **budget line**. Two
   * callers do that — the Org Budget's add-line form and the coach Budget Plan's line form — and
   * they are the two that pass this. Every other picker collected the number and dropped it on the
   * floor: the recording conversation, both Club forms and the bill's filing field all pass
   * `suggestedAmount: null` in and never read it out. On those four, a money box sitting beside a
   * real transaction amount is worse than absent — a coach can reasonably type the cost into it.
   *
   * ⚠ A DEFAULT OF `false` IS THE LOAD-BEARING HALF. Making it opt-out would leave the next new
   * caller collecting a number nothing reads, which is precisely how four of five got here.
   */
  suggestAmount?: boolean;
  /** Lets a caller point its "you must pick one" message at the search box. */
  selectId?: string;
  /** Draw the control as at fault — the picker is a required field since mig 240. */
  invalid?: boolean;
  disabled?: boolean;
  /**
   * The door + dialog this picker carries (owner ruling Q5, 2026-09-09): "Manage categories &
   * items…" as the dropdown's LAST row, opening the coach's vocabulary dialog from right here. Coach
   * mode only, and `teamId` must be set. The host passes its own refresh as `onChanged` — the dialog
   * renames, removes and folds, and every money surface in the hub re-reads on that.
   *
   * ⚠ IT ALSO WRITES THE CREATE PANEL'S "rename it later" SENTENCE (/simplify, 2026-09-09). That
   * line used to be a `manageHint` string each of four hosts hand-typed, and it had drifted once
   * already — one host dropped the clause saying the SIDE is not among the things that can change
   * later, which is exactly when a coach needs to know it. A door and its hint are one fact; the
   * control that carries the door says the sentence, once.
   *
   * ⚠⚠ `categories` HERE IS THE WHOLE LIBRARY, NOT THIS PICKER'S LIST (/review, data lens
   * 2026-09-09). Two hosts hand this control a SLICE to pick from — the fundraising form its
   * Fundraising/Sponsorship shelf, the money form its other-money-in words — and the dialog derives
   * everything it shows from the list it is given. Opened from those pickers on the picker's own
   * list, it showed one or two shelves and called that the team's vocabulary; every spending heading
   * was unreachable from that door. The host names the full library it read from the list route.
   */
  manage?: { orgSlug: string; categories: BudgetCategoryWithItems[]; onChanged: () => void };
  /**
   * ⚠⚠ A GROUP THAT IS NOT MADE OF BUDGET ITEMS, RENDERED FIRST (money centralization P2, owner
   * ruling C2, 2026-08-23).
   *
   * The recording conversation's "we paid for something" branch has to let a coach say *this pays
   * off a bill we already have*. Three shapes were drawn; the owner took the one that asks the
   * coach NOTHING: the bills they owe are simply the first group in the list this control already
   * opens, above Tournaments and Facilities, and the same typing filters both halves. That is R2
   * applied to the branch body — "is this a payable?" is a question about OUR filing system, and
   * making the coach answer it first is the habit the whole project exists to break.
   *
   * ⚠ THE CONTROL LEARNS A GROUP, NOT A DOMAIN. It knows nothing about commitments, payments or
   * money: a caller hands it labelled options and gets told which one was picked. Teaching this
   * control what a payable is would put money logic inside a control the Budget Plan and the Org
   * Budget also render.
   *
   * ⚠ EXACTLY ONE OF `value` / `leadGroup.selectedId` IS EVER SET. Picking from either group is
   * how the caller learns the other was abandoned — see `choose` and `chooseLead`.
   */
  leadGroup?: {
    /** The group heading, e.g. "Bills you owe". */
    label: string;
    options: {
      id: string;
      name: string;
      /** The fact that makes the row worth choosing — rendered at the row's end, e.g. "$350.00". */
      meta?: string;
      /** A quiet second line under `meta`, e.g. "due Nov 15". */
      metaDetail?: string;
      /** A quiet second line under the name, e.g. the bill's whole balance. */
      sub?: string;
      /**
       * Loud, on THIS row. Quiet by default, because this control is also the Budget Plan's and the
       * Org Budget's and their trailing facts are not debts.
       *
       * ⚠ THE DEFAULT IS THE HONEST ONE (/simplify, altitude lens 2026-08-23): a group-wide colour
       * would render every future lead group — "recently used", "from last season" — in alarm red.
       * ⚠ PER ROW, NOT PER GROUP (owner 2026-10-29, "Bills you owe" next payment): red is the
       * verdict on a bill that is behind, never the colour of an amount; a healthy bill in the same
       * group reads as ink. The caller knows which is which, this control only draws it.
       */
      late?: boolean;
    }[];
    selectedId: string | null;
    /**
     * The name to show at rest when `selectedId` points at something NOT in `options` — a caller
     * can select an id it deliberately left out of the pickable list (see the coach-money panel's
     * settled-bill case) without the field reading back blank. Never appears in the open dropdown;
     * it only answers "what does the closed field say".
     */
    selectedName?: string | null;
    onPick: (id: string) => void;
  };
  /**
   * ⚠ HOW MANY SHELVES SHOW, AND HOW (hosted-event filing shelf, owner 2026-10-21). The states are
   * `PickerShelves` (lib/types.ts): lead / folded / searchOnly / hidden. A club that hosts five
   * tournaments has five shelves of the same nine words, and a window that listed them all would bury
   * the word it was opened for; the caller knows which shelf is relevant, this control only knows how
   * to show one.
   * ⚠ THE CHOSEN WORD IS ALWAYS SHOWN, whatever its shelf's state — a saved record's own word must not
   * fall out of the list it is displayed in (the rule at the top of this file). And `categories` is
   * never replaced to hide a shelf: the words created inline live in it.
   * ⚠ THE CONTROL LEARNS A SHELF STATE, NOT A DOMAIN — it must never learn what a tournament is. Same
   * rule as `leadGroup`. Keyboard: typing is the way into a folded shelf; its heading is for a pointer
   * and a finger, so arrow-key order is unchanged.
   */
  shelves?: PickerShelves;
}

/** Nothing folded — one shared empty set, so a picker with no folded shelf keeps a stable identity. */
const NO_SHELVES: ReadonlySet<string> = new Set();

/** An item with its category carried along — what the flat, searchable list is made of. */
interface Row { item: BudgetItem; categoryId: string; categoryName: string }

export default function BudgetItemPicker({
  categories,
  value,
  onChange,
  direction,
  createItemEndpoint,
  createItemMode,
  adminOrgSlug,
  teamId,
  allowCreateCategory = false,
  suggestAmount = false,
  selectId,
  invalid = false,
  disabled = false,
  manage,
  leadGroup,
  shelves,
  placeholder,
  emptyNote,
  newItemNote,
  paperGround = false,
}: Props) {
  const adminOrgQuery = adminOrgSlug ? `?orgSlug=${encodeURIComponent(adminOrgSlug)}` : '';
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  /** Where the menu opens, how tall it may be, and the rect it is pinned to. See `openDropdown`. */
  const [drop, setDrop] = useState<ReturnType<typeof menuPlacement> | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  /** The menu's own box — needed so its INTERNAL scrolling is not mistaken for the page moving. */
  const menuRef = useRef<HTMLDivElement>(null);
  /* `aria-controls` has to name the menu, and this control renders three times on one screen in the
     Budget Plan's own sheets — a hardcoded id would point every box at the first one's list. */
  const listboxId = useId();

  const [addingItem, setAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemAmount, setNewItemAmount] = useState('');
  const [newItemCatId, setNewItemCatId] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState('');
  /** The hosted categories-and-items dialog (see `manage`). */
  const [managerOpen, setManagerOpen] = useState(false);

  // Local categories list that can be extended after a custom item is created
  const [localCategories, setLocalCategories] = useState<BudgetCategoryWithItems[]>(categories);
  useEffect(() => { setLocalCategories(categories); }, [categories]);

  /* The flat, searchable universe: every item this team may pick, with its category beside it so
     one string search can match either half of "Facilities · Dome block". */
  const allRows = useMemo<Row[]>(() => localCategories.flatMap(c =>
    c.items.map(item => ({ item, categoryId: c.id, categoryName: c.name })),
  ), [localCategories]);

  /* ⚠ THE SELECTED ITEM SURVIVES THE FILTER — see the header note. Everything else must match the
     side this control is choosing for. */
  const offered = useMemo(
    () => allRows.filter(r => r.item.direction === direction || r.item.id === value?.itemId),
    [allRows, direction, value?.itemId],
  );

  const q = query.trim().toLowerCase();
  /** Folded shelves a tap has opened (see `shelves`). */
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => new Set());
  const { lead: leadShelf = null, folded, searchOnly, hidden } = shelves ?? {};
  /** The shelves drawn as ONE folded heading right now: folded, not typed at, not tapped open, and
   *  nothing chosen on them. The one place the rule lives — rows, headings and counts all read it. */
  const foldedIds = useMemo<ReadonlySet<string>>(
    () => (folded && !q ? new Set([...folded].filter(id => !unfolded.has(id) && id !== value?.categoryId && !hidden?.has(id))) : NO_SHELVES),
    [folded, hidden, q, unfolded, value?.categoryId],
  );
  /** Library order, the lead shelf (when there is one) ahead of all of it — shared by the row sort and the render. */
  const shelfRank = useMemo(
    () => new Map(localCategories.map((c, i) => [c.id, c.id === leadShelf ? -1 : i])),
    [localCategories, leadShelf],
  );
  /** Words on offer per shelf — what a folded heading says, so it cannot drift from what the open shelf shows. */
  const wordsOn = useMemo(() => {
    const m = new Map<string, number>();
    offered.forEach(r => m.set(r.categoryId, (m.get(r.categoryId) ?? 0) + 1));
    return m;
  }, [offered]);
  const matches = useMemo(() => {
    const hit = (q
      ? offered.filter(r => `${r.categoryName} ${r.item.name}`.toLowerCase().includes(q))
      : offered
    ).filter(r => r.item.id === value?.itemId
      || !(hidden?.has(r.categoryId) || (!q && searchOnly?.has(r.categoryId)) || foldedIds.has(r.categoryId)));
    return [...hit].sort((a, b) => {
      const ca = shelfRank.get(a.categoryId) ?? 0;
      const cb = shelfRank.get(b.categoryId) ?? 0;
      return ca !== cb ? ca - cb : a.item.name.localeCompare(b.item.name);
    });
  }, [offered, q, value?.itemId, hidden, searchOnly, foldedIds, shelfRank]);
  /** The folded headings, in library order (a lead shelf is never folded) — only shelves with words on this side. */
  const foldedHeads = useMemo(
    () => localCategories.filter(c => foldedIds.has(c.id) && wordsOn.has(c.id) && !matches.some(r => r.categoryId === c.id)),
    [localCategories, foldedIds, wordsOn, matches],
  );

  /* The lead group's own matches, filtered by the SAME typing (C2's promise: one search, both
     halves). Kept separate from `matches` because these are not rows — they carry no category,
     no direction and no tier, and merging them would mean teaching every consumer of `matches`
     that some of its members are not items. */
  const leadMatches = useMemo(
    () => (leadGroup?.options ?? []).filter(o => !q || o.name.toLowerCase().includes(q)),
    [leadGroup, q],
  );

  /* ⚠ "ALREADY EXISTS" AND THE ENTER FALLBACK READ WHAT THE LIST SHOWS, not everything on offer: a word that
     lives only on a HIDDEN shelf must neither suppress "+ Add" nor be the row Enter files under (it would
     silently use a shelf the window deliberately hid). `matches` is lead-first and hidden-free. */
  const exact = matches.some(r => r.item.name.toLowerCase() === q);
  const canCreate = q.length > 0 && !exact && !disabled;
  /* ⚠ KEYBOARD ORDER IS RENDER ORDER: lead options, then items, then "+ Add". A cursor index that
     did not account for the lead group would move the highlight and select a DIFFERENT row. */
  const optionCount = leadMatches.length + matches.length + (canCreate ? 1 : 0) + (manage ? 1 : 0);
  /** The door's cursor index — always the last row, after "+ Add" when that is shown. */
  const manageIdx = manage ? optionCount - 1 : -1;

  function openManager() {
    setOpen(false);
    setActiveIdx(-1);
    setManagerOpen(true);
  }

  /**
   * ⚠⚠ WHICH NAMES APPEAR MORE THAN ONCE ON THIS SIDE — the whole reason the tier tags exist.
   *
   * Since the item-integrity ruling a club's *Grant* and a team's own *Grant* are two legitimate
   * rows rather than something to be merged away. That is only safe if a coach can tell them apart,
   * which is what the chips in the list do. The INPUT is the harder half: at rest it shows
   * "Fundraising · Grant" and a coach re-opening a saved record cannot see which one they picked.
   *
   * ⚠ SO THE INPUT NAMES THE TIER ONLY WHEN IT IS ACTUALLY AMBIGUOUS. Appending it always would put
   * "(Standard)" on the ninety per cent of rows where nothing is in doubt — noise that teaches a
   * coach to stop reading the end of the field, which is exactly where the signal would be.
   */
  const ambiguousNames = useMemo(() => {
    const seen = new Map<string, number>();
    offered.forEach(r => {
      const key = r.item.name.trim().toLowerCase();
      seen.set(key, (seen.get(key) ?? 0) + 1);
    });
    return new Set([...seen.entries()].filter(([, n]) => n > 1).map(([k]) => k));
  }, [offered]);

  /** A chosen lead option displays as itself — it has no "Category · Item" shape to borrow.
   *  Falls back to `selectedName` when the id isn't among the offered options (see its own doc). */
  const selectedLead = leadGroup?.selectedId
    ? leadGroup.options.find(o => o.id === leadGroup.selectedId)
      ?? (leadGroup.selectedName ? { id: leadGroup.selectedId, name: leadGroup.selectedName } : null)
    : null;

  const selectedLabel = (() => {
    if (selectedLead) return selectedLead.name;
    if (!value?.itemId) return '';
    /* ⚠ THE LIVE NAME WINS OVER THE SNAPSHOT (/review, concurrency lens 2026-09-09). `value` carries
       the names as they were at selection time; the dialog this control now hosts can rename the
       very item that is selected, and the host re-reads — so the list knows the new name while the
       field would have kept showing the old one on a form about to be saved. The snapshot is only
       the fallback for an item the list no longer offers. */
    const chosen = offered.find(r => r.item.id === value.itemId);
    const itemName = chosen?.item.name ?? value.itemName;
    const base = `${chosen?.categoryName ?? value.categoryName} · ${itemName}`;
    if (!ambiguousNames.has(itemName.trim().toLowerCase())) return base;
    return chosen
      ? `${base} (${ITEM_TIER_LABEL[budgetItemTier({ org_id: chosen.item.orgId, team_id: chosen.item.teamId })]})`
      : base;
  })();

  /* ⚠ A MENU PINNED TO A MEASURED RECT MUST CLOSE WHEN THE PAGE MOVES, or it hangs in space beside
     the field it belongs to. Cheaper and steadier than re-measuring on every scroll frame, and the
     coach's next tap reopens it in the right place. Capture phase, so a scroll inside the modal
     counts as well as the window's own.

     ⚠⚠ EXCEPT THE MENU'S OWN SCROLL, AND THAT OMISSION SHIPPED (owner-found 2026-09-02:
     *"when I try to scroll down on this drop down it closes the dropdown and I lose it"*). The list
     is `max-height` + `overflow-y: auto`, so reading it scrolls it — and in CAPTURE phase that
     reaches this listener as a scroll on the way down, identical to the page moving. The control
     closed itself the instant a coach tried to look past the sixth item, on a menu whose whole
     purpose is a long searchable list.
     ⚖ The distinction is the EVENT'S TARGET, not the event: a scroll that starts inside the menu is
     the coach reading it; a scroll anywhere else is the ground shifting under it. `contains`
     includes the node itself, so the menu scrolling as one box is covered.
     ⚠ Resize still always closes — a resize genuinely invalidates the measured rect. */
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof Node && menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  function openDropdown() {
    const el = inputRef.current;
    if (el) {
      /* ⚠⚠ THE MENU FITS THE BOX IT IS ACTUALLY IN, NOT THE VIEWPORT (owner-found 2026-09-01).
         This measured `window.innerHeight` and opened a fixed 260px list. Inside a SHORT modal that
         is wrong twice over: there is plenty of viewport below, so it never flipped — and the list
         was taller than the dialog, so the modal's own `overflow-y: auto` clipped it to two rows.
         The club tab's filing dialog is two fields tall and showed exactly that.

         Its own comment already knew the control "sits inside scrollable modals"; it just measured
         the wrong rectangle. Now: find the box that will clip us, take the room on each side, open
         towards the roomier one, and cap the height to what is really there. A tall page is
         unchanged — the viewport is the fallback bound and 260px still wins whenever it fits. */
      setDrop(menuPlacement(el));
    }
    setOpen(true);
  }

  /** Picking from the lead group. The caller is responsible for clearing whatever `value` held —
   *  this control never invents an item selection, so it cannot clear one either. */
  function chooseLead(id: string) {
    leadGroup?.onPick(id);
    setQuery('');
    setActiveIdx(-1);
    setOpen(false);
  }

  function choose(row: Row) {
    onChange({
      categoryId:      row.categoryId,
      categoryName:    row.categoryName,
      itemId:          row.item.id,
      itemName:        row.item.name,
      suggestedAmount: row.item.suggestedAmount,
      actualSource:    row.item.actualSource,
    });
    setQuery('');
    setActiveIdx(-1);
    /* ⚠ NO `inputRef.current?.blur()` HERE. It read a ref from a function handed straight to JSX,
       which React's own lint rule refuses — and it bought nothing: closing the menu is what a coach
       sees, and the input already renders the chosen "Category · Item" the moment `open` is false. */
    setOpen(false);
  }

  function startCreate() {
    setAddingItem(true);
    setNewItemName(query.trim());
    setNewItemAmount('');
    /* Pre-pick the category when the search names one — typing "travel bus" already answered half
       the question, and asking it again reads as the form not having listened. */
    const named = localCategories.find(c => q.includes(c.name.toLowerCase()));
    setNewItemCatId(named?.id ?? value?.categoryId ?? '');
    setSaveError('');
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openDropdown();
      setActiveIdx(i => Math.min(i + 1, optionCount - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Same order as `renderOptions` and `optionCount`: lead group, then items, then create.
      const lead = leadMatches.length;
      if (activeIdx >= 0 && activeIdx < lead) chooseLead(leadMatches[activeIdx].id);
      else if (activeIdx >= lead && activeIdx < lead + matches.length) choose(matches[activeIdx - lead]);
      else if (activeIdx === lead + matches.length && canCreate) startCreate();
      else if (manage && activeIdx === manageIdx) openManager();
      else {
        const m = matches.find(r => r.item.name.toLowerCase() === q);
        if (m) choose(m);
        else if (canCreate) startCreate();
      }
    } else if (e.key === 'Escape' && open) {
      /* ⚠ THE MENU OWNS ITS OWN ESCAPE (§134 walk). This picker lives inside rooms and Questions
         whose accessibility floor closes on an Escape from anywhere inside their panel — so
         dismissing the suggestion list also closed the record around it. `claimEscape` marks the
         native event; the floor reads the mark. ⚠ It replaced `e.stopPropagation()`, which could
         never work (two SIBLING listeners on `document`) — the whole story is in
         `components/coaches/escapeOwnership.ts` and is worth reading before touching this line.
         Only while the list is open: a closed picker lets Escape through to the dialog. */
      claimEscape(e);
      setOpen(false);
    }
  }

  async function handleSaveCustomItem() {
    const name = newItemName.trim();
    if (!name || !newItemCatId) return;
    setSaving(true);
    setSaveError('');

    try {
      let url: string;
      let body: Record<string, unknown>;

      /* ⚠ THE FIGURE ONLY TRAVELS WHERE IT WAS ASKED FOR. With the field hidden the state is
         always empty anyway — this is belt and braces so a hidden control can never post a
         number a coach could not see themselves typing. */
      const suggested = suggestAmount && newItemAmount ? Number(newItemAmount) : null;

      if (createItemMode === 'admin') {
        url  = `${createItemEndpoint}/${newItemCatId}/items${adminOrgQuery}`;
        body = { name, suggestedAmount: suggested, direction };
      } else {
        url  = createItemEndpoint;
        // ⚠ `teamId` IS REQUIRED BY THE SERVER (mig 240) — a coach's item belongs to their team and
        // appears in no other team's picker. Omitting it used to mean "org-wide", which is the
        // behaviour this replaced, so the server refuses rather than assuming.
        // ⚠ `direction` IS REQUIRED TOO (mig 246) — a word with no side appears under neither pill.
        body = {
          categoryId: newItemCatId, teamId, name, direction,
          suggestedAmount: suggested,
        };
      }

      const res  = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create item');

      const newItem: BudgetItem = data.item;
      const cat = localCategories.find(c => c.id === newItemCatId);

      setLocalCategories(prev => prev.map(c =>
        c.id !== newItemCatId ? c : { ...c, items: [...c.items, newItem] }
      ));
      setAddingItem(false);
      setQuery('');

      onChange({
        categoryId:      newItemCatId,
        categoryName:    cat?.name ?? '',
        itemId:          newItem.id,
        itemName:        newItem.name,
        suggestedAmount: newItem.suggestedAmount,
        /* ⚠ THE SERVER'S ANSWER, NOT AN ASSUMED ONE (mig 280). A word a coach invents is born
           'typed' — there is no machinery behind a name someone just typed — but the value comes
           back off the created row rather than being hardcoded here, so this cannot drift from what
           the database actually stored. */
        actualSource:    newItem.actualSource,
      });
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : 'Failed to create item');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCustomCategory() {
    const name = newCatName.trim();
    if (!name) return;
    setCatSaving(true);
    setCatError('');

    try {
      const res = await fetch(createItemMode === 'admin' ? `${createItemEndpoint}${adminOrgQuery}` : createItemEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        /* ⚠⚠ `teamId` TRAVELS WITH THE NAME (fixed 2026-09-09). Since mig 277 a category belongs to
           the team that made it, and the coach route checks money-write on THAT team — with no team
           named it answered 400 "teamId is required and must be a team you coach" to every coach
           who tried, from every money form, for five days. Nothing reported it: the sentence was
           shown in the create panel's error slot and read as the coach's own mistake. */
        // The admin route reads `name` (the coach route reads `newCategoryName`). No admin screen
        // turns category creation on today — this keeps the path honest for the day one does.
        body: JSON.stringify(createItemMode === 'coach'
          ? { newCategoryName: name, teamId }
          : { name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create category');

      const newCat: BudgetCategoryWithItems = data.category;
      setLocalCategories(prev => [...prev, newCat]);
      setAddingCategory(false);
      /* A brand-new category has no items yet, so the coach lands back in the item form with it
         chosen — the half they came here for is done, and the other half is one field away. */
      setNewItemCatId(newCat.id);
      setAddingItem(true);
    } catch (e: unknown) {
      setCatError(e instanceof Error ? e.message : 'Failed to create category');
    } finally {
      setCatSaving(false);
    }
  }

  /** The lead group — its own heading, its own rows, above everything (C2). */
  function renderLeadOptions() {
    if (leadMatches.length === 0) return null;
    return (
      <>
        <div className={`${styles.optGroup} ${styles.optGroupLead}`}>{leadGroup!.label}</div>
        {leadMatches.map((o, i) => (
          <button
            type="button"
            key={o.id}
            className={`${styles.opt} ${i === activeIdx ? styles.optActive : ''}`}
            onMouseDown={e => e.preventDefault()}
            onClick={() => chooseLead(o.id)}
          >
            <span className={styles.optText}>
              <span className={styles.optName}>{o.name}</span>
              {o.sub && <span className={styles.optSub}>{o.sub}</span>}
            </span>
            {o.meta && (
              <span className={`${styles.optMeta} ${o.late ? styles.optMetaLate : ''}`}>
                <span>{o.meta}</span>
                {o.metaDetail && <span className={styles.optMetaDetail}>{o.late ? `⚠ ${o.metaDetail}` : o.metaDetail}</span>}
              </span>
            )}
          </button>
        ))}
      </>
    );
  }

  // ── The dropdown's rows, with a category heading whenever the group changes ──
  function renderOptions() {
    const out: React.ReactNode[] = [];
    let lastCat: string | null = null;
    // The lead group occupies the first indices — see `optionCount`.
    const lead = leadMatches.length;
    /* Folded shelves with no row on show are headings of their own, merged in at their place in the
       library's order. Rows keep their `matches` index, so the keyboard order is the render order. */
    let nextFolded = 0;
    const flushFolded = (before: number) => {
      while (nextFolded < foldedHeads.length && (shelfRank.get(foldedHeads[nextFolded].id) ?? 0) < before) {
        const c = foldedHeads[nextFolded++];
        out.push(foldHeading(c.id, c.name, wordsOn.get(c.id) ?? 0, false));
      }
    };

    matches.forEach((row, i) => {
      if (row.categoryId !== lastCat) {
        flushFolded(shelfRank.get(row.categoryId) ?? 0);
        if (row.categoryId === leadShelf) {
          out.push(
            <div key={`c-${row.categoryId}`} className={`${styles.optGroup} ${styles.optGroupLead} ${styles.optGroupRow}`}>
              <span>{row.categoryName}</span>
              {shelves?.leadNote && <span className={styles.optGroupAside}>{shelves.leadNote}</span>}
            </div>,
          );
        } else if (folded?.has(row.categoryId) && !q && row.categoryId !== value?.categoryId) {
          /* (A folded shelf open only because it holds the chosen word is a plain heading: it cannot be folded.) */
          out.push(foldHeading(row.categoryId, row.categoryName, wordsOn.get(row.categoryId) ?? 0, true));
        } else {
          out.push(<div key={`c-${row.categoryId}`} className={styles.optGroup}>{row.categoryName}</div>);
        }
        lastCat = row.categoryId;
      }
      out.push(
        <button
          type="button"
          key={row.item.id}
          className={`${styles.opt} ${i + lead === activeIdx ? styles.optActive : ''}`}
          onMouseDown={e => e.preventDefault()}
          onClick={() => choose(row)}
        >
          <span>{row.item.name}</span>
          {/* The one word that can be off-side is the one already chosen — say so rather than
              letting it look like the filter is leaking. */}
          {row.item.direction !== direction && (
            <span className={styles.optOffside}>on the other side</span>
          )}
          {/* ⚠⚠ WHERE THE WORD CAME FROM, ON EVERY ROW (owner mockup 484b5971). Two words with one
              name are legitimate now — a club's *Grant* beside a team's own — so publishing stopped
              deleting the duplicate, and this chip is what pays for that: without it a coach meets
              two identical rows and picks at random, splitting a season's history across both.
              ⚠ NEVER COLOUR ALONE. Each chip carries its word, because this list renders in a warm
              theme and a dark one and the three tiers must survive both. */}
          {(() => {
            const tier = budgetItemTier({ org_id: row.item.orgId, team_id: row.item.teamId });
            return (
              <span className={`${styles.optTier} ${styles[`tier_${tier}`]}`}>
                {ITEM_TIER_LABEL[tier]}
              </span>
            );
          })()}
        </button>,
      );
    });
    flushFolded(Number.POSITIVE_INFINITY);
    return out;
  }

  /** A shelf's one heading row when it is folded or has been opened from a fold: its name, how many words
   *  it holds on this side, and a turning arrow. A real button — the mouse-down keeps the field focused so
   *  the menu stays open, as the rows do. */
  function foldHeading(id: string, name: string, count: number, isOpen: boolean) {
    return (
      <button
        type="button"
        key={`f-${id}`}
        className={`${styles.optGroup} ${styles.optGroupRow} ${styles.optFold}`}
        aria-expanded={isOpen}
        onMouseDown={e => e.preventDefault()}
        onClick={() => {
          setActiveIdx(-1); // the rows move under the highlight, so it starts again
          setUnfolded(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
          });
        }}
      >
        <span>{name}</span>
        <span className={`${styles.optGroupAside} ${styles.optFoldCount}`}>
          {count} {count === 1 ? 'word' : 'words'}
          <span className={styles.optFoldChev} aria-hidden>▸</span>
        </span>
      </button>
    );
  }

  return (
    /* ⚠ `data-escape-owner` WHILE THE LIST IS OPEN — the contract `useDialogFloor` reads. This
       picker lives inside rooms and Questions whose accessibility floor closes on an Escape from
       anywhere in their panel, and dismissing the suggestion list was closing the record around it
       (owner, §134 walk). The attribute is the whole fix; the `stopPropagation()` in `onKeyDown`
       below is kept for React-tree ancestors and never reached the floor's sibling listener.
       ⚠ Conditional on `open`: a CLOSED picker must let Escape through to the dialog, which is
       what a coach means then. */
    <div className={styles.picker} data-escape-owner={open ? '' : undefined}>
      {!addingItem && !addingCategory && (
        <div className={styles.comboWrap}>
          <input
            ref={inputRef}
            id={selectId}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-label="Category and item"
            autoComplete="off"
            disabled={disabled}
            className={`${styles.input} ${paperGround ? styles.inputPaper : ''} ${invalid ? styles.inputBad : ''} ${(value?.itemId || selectedLead) && !open ? styles.inputChosen : ''}`}
            placeholder={placeholder
              ?? (leadGroup && leadGroup.options.length > 0
                ? 'Search a bill you owe, or what the cost was for'
                : direction === 'in'
                  ? 'Search what this is — e.g. “sponsorship”, “grant”'
                  : 'Search what this is — e.g. “diamond”, “entry”')}
            value={open ? query : (selectedLabel || query)}
            onChange={e => { setQuery(e.target.value); openDropdown(); setActiveIdx(-1); }}
            onFocus={() => { setQuery(''); openDropdown(); }}
            /* ⚠ THE QUERY CLEARS ON THE WAY OUT. Typing "dom" and then clicking away left the box
               reading "dom" with nothing actually selected — a control that looks answered and
               isn't, which is the exact failure the old two-select version could not have. The
               delay lets a click on an option land first (`choose` clears it anyway), and the
               create flow copies the query into its own field synchronously before this fires. */
            onBlur={() => setTimeout(() => { setOpen(false); setQuery(''); }, 150)}
            onKeyDown={onKeyDown}
          />
          {open && (
            <div
              ref={menuRef}
              id={listboxId}
              className={styles.dropdown}
              /* Pinned to the field's measured rect. The stylesheet owns the look and the 260px cap;
                 these five values are the only thing that has to be measured at open time. */
              style={drop ? (drop.up
                ? { left: drop.left, width: drop.width, bottom: drop.bottom, maxHeight: drop.maxH }
                : { left: drop.left, width: drop.width, top: drop.top, maxHeight: drop.maxH })
                : undefined}
              role="listbox"
            >
              {renderLeadOptions()}
              {(matches.length > 0 || foldedHeads.length > 0) && renderOptions()}
              {/* ⚠ "Nothing matches" must not appear while the lead group HAS a match — typing a
                  bill's name legitimately empties the item half, and saying the search found
                  nothing above a row it plainly found is the control calling itself a liar. */}
              {matches.length === 0 && leadMatches.length === 0 && foldedHeads.length === 0 && (
                <div className={styles.dropEmpty}>
                  {q
                    ? <>Nothing on this side matches “{query.trim()}”.</>
                    : offered.length > 0
                      ? <>Type to find a word.</>
                      : <>Your list has no words under {SIDE_FLOW_LABEL[direction]} yet.</>}
                  {emptyNote && <span className={styles.dropEmptyNote}>{emptyNote}</span>}
                </div>
              )}
              {canCreate && (
                <button
                  type="button"
                  className={`${styles.opt} ${styles.optCreate} ${activeIdx === leadMatches.length + matches.length ? styles.optActive : ''}`}
                  onMouseDown={e => e.preventDefault()}
                  onClick={startCreate}
                >
                  + Add “{query.trim()}” to your list
                </button>
              )}
              {manage && (
                /* ⚠ THE ONE CONTEXTUAL DOOR (owner ruling Q5, 2026-09-09) — the dropdown's last row,
                   where "Manage tags…" already sits in the tags combobox: findable exactly where a
                   coach is thinking about the word, costing the form nothing. Shown even over an
                   empty list, because the dialog's own empty state teaches. `onMouseDown`
                   preventDefault keeps the input's focus so the blur timer never races the click. */
                <button
                  type="button"
                  className={`${styles.opt} ${styles.optDoor} ${activeIdx === manageIdx ? styles.optActive : ''}`}
                  onMouseDown={e => e.preventDefault()}
                  onClick={openManager}
                >
                  <Settings2 size={13} aria-hidden /> {MANAGE_DOOR_LABEL}…
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inline custom-category form */}
      {addingCategory && (
        <div className={styles.addForm}>
          <div className={styles.addFormRow}>
            <div className={styles.field} style={{ flex: 1 }}>
              <label className={styles.label}>Category name</label>
              <input
                className={styles.input}
                type="text"
                value={newCatName}
                onChange={e => setNewCatName(e.target.value.slice(0, 80))}
                placeholder="e.g. Sponsorships"
                maxLength={80}
                autoFocus
                disabled={catSaving}
              />
            </div>
          </div>
          {catError && <p className={styles.error}>{catError}</p>}
          <div className={styles.addFormActions}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => { setAddingCategory(false); setAddingItem(true); setCatError(''); }}
              disabled={catSaving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-lime"
              onClick={handleSaveCustomCategory}
              disabled={catSaving || !newCatName.trim()}
            >
              {catSaving ? 'Saving…' : 'Add Category'}
            </button>
          </div>
          <p className={styles.hint}>
            This category will be saved to your org&apos;s library and become selectable for all coaches.
          </p>
        </div>
      )}

      {/* Inline custom-item form.
          ⚠ IT CARRIES ITS OWN CATEGORY SELECT NOW. With one search box above, there is no longer a
          category control for it to inherit from — and an item belongs to exactly one category, so
          the question has to be asked somewhere. */}
      {addingItem && (
        <div className={styles.addForm}>
          <div className={styles.addFormRow}>
            <div className={styles.field} style={{ flex: 2 }}>
              <label className={styles.label}>Item name</label>
              <input
                className={styles.input}
                type="text"
                value={newItemName}
                onChange={e => setNewItemName(e.target.value.slice(0, 80))}
                placeholder="e.g. Batting Cage Rental"
                maxLength={80}
                autoFocus
                disabled={saving}
              />
            </div>
            {/* Only where a caller can USE it — see `suggestAmount`. On the recording
                conversation, the Club forms and a bill's filing field this box did nothing but
                sit beside a real amount inviting confusion. */}
            {suggestAmount && (
              <div className={styles.field} style={{ flex: 1 }}>
                {/* No "(optional)" tag — the 08-26 ruling: mark the few required, never the many optional. */}
                <label className={styles.label}>Suggested $</label>
                <input
                  className={styles.input}
                  type="number" inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={newItemAmount}
                  onChange={e => setNewItemAmount(e.target.value)}
                  placeholder="0.00"
                  disabled={saving}
                />
              </div>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Category</label>
            <select
              className={styles.select}
              value={newItemCatId}
              onChange={e => {
                if (e.target.value === '__addcat__') {
                  setAddingItem(false);
                  setAddingCategory(true);
                  setNewCatName('');
                  setCatError('');
                  return;
                }
                setNewItemCatId(e.target.value);
              }}
              disabled={saving}
            >
              <option value="">— select category —</option>
              {localCategories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
              {allowCreateCategory && <option value="__addcat__">+ Add custom category…</option>}
            </select>
          </div>
          {/* ⚠⚠ THE SIDE IS STATED, NOT ASKED (mig 246). It comes from the control this was opened
              from — the coach was already on a money-out line, or already on a money-in one — so
              asking again would be asking them to answer a question they have just answered, and
              getting a different answer is how a word ends up somewhere they cannot find it. */}
          <p className={styles.sideNote}>
            Saved under <strong>{SIDE_FLOW_LABEL[direction]}</strong> — because that is what you are recording.
            {/* ⚠⚠ WHERE THE WORD WILL REPORT, STATED AT THE MOMENT IT IS CREATED AND NEVER ASKED
                (owner ruling 2026-09-08). The shelf decides who fills a money-in word in, and the
                two derived shelves are self-explanatory — a word on Fundraising is filled in from a
                drive, which is the whole point of putting it there. The one that needs saying is the
                other case: a coach inventing a heading ("Team stuff") is not choosing a side of the
                books, and most coach-made categories are cost categories, so the product answers the
                question rather than posing it. ⚠ ONLY on the money-IN side: every spending word
                reports under Costs, and saying so on each would be noise.
                ⚠ "Other income", NOT "Expected other income" (owner, 2026-09-08). The budget
                ladder took "Expected" off every section heading the same day, so the mockup's own
                wording would have named a heading no screen carries. */}
            {(() => {
              /* Computed HERE rather than in the render body, so it costs nothing on the keystrokes
                 that re-render this control while the create panel is closed. */
              const chosen = localCategories.find(c => c.id === newItemCatId);
              /* ⚠ THE SIDE GOES WITH IT. The caller's sentence is usually about one side of the
                 books, and this control is the only thing that knows which side it is choosing for —
                 handing over the category alone is how the money-in note ended up on cost words. */
              const note = chosen ? newItemNote?.(chosen, direction) : null;
              return note ? ` ${note}` : null;
            })()}
            {/* The door's own sentence — see `manage`. The side clause is the part that matters:
                it is the one thing the dialog cannot change later. */}
            {manage ? ` Rename or remove it later from ${MANAGE_DOOR_LABEL} — but it stays on this side.` : ''}
          </p>
          {saveError && <p className={styles.error}>{saveError}</p>}
          <div className={styles.addFormActions}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => { setAddingItem(false); setSaveError(''); }}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-lime"
              onClick={handleSaveCustomItem}
              disabled={saving || !newItemName.trim() || !newItemCatId}
            >
              {saving ? 'Saving…' : 'Add item'}
            </button>
          </div>
          <p className={styles.hint}>
            {/* ⚠ THIS SENTENCE WAS A LIE FROM THE MOMENT mig 240 SHIPPED, and it is the exact copy
                two separate code comments predicted would be missed. A coach's item belongs to
                THEIR TEAM now and appears in no other team's list until a club admin publishes it;
                an admin's belongs to the club from the start. */}
            {createItemMode === 'coach'
              ? 'This item is saved to this team’s list — no other team will see it unless your club chooses to share it.'
              : 'This item will be saved to your org’s library and become selectable for all coaches.'}
          </p>
        </div>
      )}

      {/* ⚠ THE PICKER HOSTS THE DIALOG ITSELF when given `manage`, so a call site adopts the door and
          the dialog with ONE prop and can never wire one without the other — the shape the tags
          combobox set (2026-09-01). The host's refresh rides `manage.onChanged`: the dialog renames,
          removes and folds, the host re-reads, and this control's local copy follows the prop. */}
      {manage && teamId && managerOpen && (
        <BudgetItemManagerModal
          orgSlug={manage.orgSlug}
          teamId={teamId}
          categories={manage.categories}
          onClose={() => setManagerOpen(false)}
          onChanged={manage.onChanged}
        />
      )}
    </div>
  );
}
