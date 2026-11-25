import {defineField, defineType} from 'sanity'

export const todayPage = defineType({
  name: 'todayPage',
  title: 'Today Page',
  type: 'document',
  groups: [
    {name: 'header', title: 'Masthead', default: true},
    {name: 'action', title: 'Daily Action'},
    {name: 'firstRun', title: 'First Run'},
    {name: 'progress', title: 'Progress & History'},
    {name: 'sheet', title: 'Kept-Day Sheet'},
    {name: 'celebration', title: 'Celebration Screens'},
    {name: 'states', title: 'Empty & Error States'},
  ],
  fields: [
    // ── Masthead ────────────────────────────────────────────────────
    defineField({
      name: 'dayWord',
      title: 'Day Word',
      description: 'Beside the big day number, e.g. "Day"',
      type: 'string',
      initialValue: 'Day',
      group: 'header',
    }),
    defineField({
      name: 'streakUnit',
      title: 'Streak Unit',
      description: 'After the streak count in its piece, e.g. "day streak". Hidden when the streak is 0.',
      type: 'string',
      initialValue: 'day streak',
      group: 'header',
    }),
    defineField({
      name: 'weekCaption',
      title: 'Week Caption',
      description: 'Under the week track. Variables: {week}, {theme}',
      type: 'string',
      initialValue: 'Week {week} · {theme}',
      group: 'header',
    }),
    defineField({
      name: 'tileLabel',
      title: 'Tile (Screen Reader)',
      description: 'A day not reached yet, read aloud. Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}',
      group: 'header',
    }),
    defineField({
      name: 'keptTileLabel',
      title: 'Kept Tile (Screen Reader)',
      description: 'Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}, kept',
      group: 'header',
    }),
    defineField({
      name: 'todayTileLabel',
      title: "Today's Tile (Screen Reader)",
      description: 'Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}, today',
      group: 'header',
    }),
    defineField({
      name: 'nextTileLabel',
      title: "Tomorrow's Tile (Screen Reader)",
      description: 'Variable: {day}',
      type: 'string',
      initialValue: 'Day {day}, opens tomorrow',
      group: 'header',
    }),
    defineField({
      name: 'boardWeekLabel',
      title: 'Board Row Label',
      description: 'Heads each week of the full board at program end. Keep it to 2–3 characters. Variable: {week}',
      type: 'string',
      initialValue: 'W{week}',
      group: 'header',
    }),

    // ── Daily action ────────────────────────────────────────────────
    defineField({
      name: 'deckLabel',
      title: 'Deck Count',
      description: 'On the deck at the top right. Variable: {count} (cards left)',
      type: 'string',
      initialValue: '{count} left',
      group: 'action',
    }),
    defineField({
      name: 'deckA11yLabel',
      title: 'Deck (Screen Reader)',
      description: 'Variable: {count}',
      type: 'string',
      initialValue: '{count} cards left in the deck',
      group: 'action',
    }),
    defineField({
      name: 'cardFlipHint',
      title: 'Card Flip Hint',
      description: "On the card's front; also heads its back, e.g. \"Why this works\"",
      type: 'string',
      initialValue: 'Why this works',
      group: 'action',
    }),
    defineField({
      name: 'cardBackHint',
      title: 'Card Back Hint',
      description: 'On the back, to turn the card over again, e.g. "Back to the action"',
      type: 'string',
      initialValue: 'Back to the action',
      group: 'action',
    }),
    defineField({
      name: 'minutesUnit',
      title: 'Minutes Unit',
      description: 'After the duration on the card, e.g. "min"',
      type: 'string',
      initialValue: 'min',
      group: 'action',
    }),
    defineField({
      name: 'completeCta',
      title: 'Complete Button',
      description: 'The footer button, e.g. "Mark as done"',
      type: 'string',
      initialValue: 'Mark as done',
      group: 'action',
    }),
    defineField({
      name: 'writeFailedNotice',
      title: 'Save Failed Notice',
      description: 'Above the button when marking the day as done fails. The button retries.',
      type: 'string',
      initialValue: "Couldn't save today. Try again.",
      group: 'action',
    }),

    // ── First run (day one only) ──────────────────────────────────────
    defineField({
      name: 'firstRunCta',
      title: 'First Run CTA',
      description: "Replaces the complete button's label on day one only",
      type: 'string',
      initialValue: 'Begin day 1',
      group: 'firstRun',
    }),
    defineField({
      name: 'firstRunCaption',
      title: 'First Run Caption',
      description: 'One line under the button on day one only',
      type: 'string',
      initialValue: 'Your first tile fills when you finish.',
      group: 'firstRun',
    }),

    // ── Progress & history ──────────────────────────────────────────
    defineField({
      name: 'doneTodayHeading',
      title: 'Done-For-Today Heading',
      description: 'The kept card once today is done. The numeral above already shows the day — do not repeat it. Variable: {day}',
      type: 'string',
      initialValue: 'Kept for today',
      group: 'progress',
    }),
    defineField({
      name: 'doneTodayBody',
      title: 'Done-For-Today Body',
      description: 'Variable: {day} — the day that opens next',
      type: 'string',
      initialValue: 'Day {day} opens tomorrow.',
      group: 'progress',
    }),
    defineField({
      name: 'historyLabel',
      title: 'Kept List Label',
      description: 'Heads the list of kept days. Variable: {count}',
      type: 'string',
      initialValue: 'Kept so far',
      group: 'progress',
    }),
    defineField({
      name: 'historyRowLabel',
      title: 'Kept Row Label',
      description: "A kept day whose action has no title; also the kept-day sheet's spoken name. Variable: {day}",
      type: 'string',
      initialValue: 'Day {day}',
      group: 'progress',
    }),
    defineField({
      name: 'programCompleteState',
      title: 'Program Finished Card',
      description:
        'The kept card on Today once every day is done, under the full board. ' +
        'Variables in body: {total}, {program}',
      type: 'screenState',
      group: 'progress',
    }),
    defineField({
      name: 'nextProgram',
      title: 'Next Program Screen',
      description:
        'The screen "Choose your next program" opens, once a program is finished. ' +
        "The button's own label is Program Finished Card → Button Label.",
      type: 'object',
      group: 'progress',
      options: {collapsible: true, collapsed: true},
      fields: [
        defineField({
          name: 'overline',
          title: 'Overline',
          description: 'Above the title. Variable: {program} (the finished program)',
          type: 'string',
          initialValue: 'After {program}',
        }),
        defineField({
          name: 'title',
          title: 'Title',
          type: 'string',
          initialValue: 'Your next program',
        }),
        defineField({
          name: 'stateLabel',
          title: 'State Label',
          description: 'Over the three-way control for how things are between them now',
          type: 'string',
          initialValue: 'Your relationship now',
        }),
        defineField({
          name: 'chooseCta',
          title: 'Start Button',
          description: "The best match's button",
          type: 'string',
          initialValue: 'Start this program',
        }),
        defineField({
          name: 'lockedLabelOne',
          title: 'Locked Row: One To Go',
          description:
            'A locked program with 1 more program to finish. A whole string, not a plural template.',
          type: 'string',
          initialValue: 'Unlocks after 1 more program',
        }),
        defineField({
          name: 'lockedLabelOther',
          title: 'Locked Row: Several To Go',
          description: 'A locked program with 2 or more to finish. Variable: {count}',
          type: 'string',
          initialValue: 'Unlocks after {count} more programs',
        }),
        defineField({
          name: 'startError',
          title: 'Start Failed Notice',
          description: 'Under the card when starting fails. Variable: {program}',
          type: 'string',
          initialValue: "Couldn't start {program}. Try again.",
        }),
        defineField({
          name: 'backA11y',
          title: 'Back (Screen Reader)',
          description: "The back icon's label",
          type: 'string',
          initialValue: 'Back to Today',
        }),
        defineField({
          name: 'emptyState',
          title: 'Nothing Available',
          description:
            'When every program that fits that answer is done. Heading and button only: ' +
            'the state control above already shows the way to other programs.',
          type: 'screenState',
        }),
      ],
    }),

    // ── Kept-day sheet ──────────────────────────────────────────────
    defineField({
      name: 'keptSheetTitle',
      title: 'Sheet Title',
      description: 'Tap a kept tile to open the sheet. Variables: {day}, {date}',
      type: 'string',
      initialValue: 'Day {day} · {date}',
      group: 'sheet',
    }),
    defineField({
      name: 'keptSheetFeelLabel',
      title: 'Reflection Label',
      description: 'Above the reflection the user chose. The row is left out when there is none.',
      type: 'string',
      initialValue: 'How it felt',
      group: 'sheet',
    }),
    defineField({
      name: 'keptSheetKeptLabel',
      title: 'Kept Mark',
      description: 'Beside the check at the foot of the sheet, e.g. "Kept"',
      type: 'string',
      initialValue: 'Kept',
      group: 'sheet',
    }),

    // ── Celebrations (end states on the table: the day on Today, the week on
    // the board, the program on the board at night) ────────────────────
    defineField({
      name: 'reflectionPrompt',
      title: 'Reflection Prompt',
      description: 'Under the plaque when a day is kept, e.g. "How did that feel?"',
      type: 'string',
      group: 'celebration',
    }),
    defineField({
      name: 'reflectionOptions',
      title: 'Reflection Options',
      description:
        'The one-tap answers. Values are stored in Supabase, so only the labels are free text.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'value',
              title: 'Value',
              type: 'string',
              // Must stay in sync with the `reflection` check constraint on
              // public.user_action_completions.
              options: {list: ['easy', 'insightful', 'challenging']},
              validation: (Rule) => Rule.required(),
            }),
            defineField({name: 'label', title: 'Label', type: 'string'}),
          ],
          preview: {select: {title: 'label', subtitle: 'value'}},
        },
      ],
      validation: (Rule) => Rule.max(3),
      group: 'celebration',
    }),
    defineField({
      name: 'actionCompleteState',
      title: 'Day Kept (Plaque)',
      description:
        'The plaque dealt into the slot the card left: heading and line. Its counters show the day, so the copy need not. Variable: {day}',
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'plaqueKeptLabel',
      title: 'Plaque: Days Kept Counter',
      description: 'Above the days-kept count, e.g. "Days kept"',
      type: 'string',
      initialValue: 'Days kept',
      group: 'celebration',
    }),
    defineField({
      name: 'plaqueWeekLabel',
      title: 'Plaque: This Week Counter',
      description: "Above this week's count, e.g. \"This week\"",
      type: 'string',
      initialValue: 'This week',
      group: 'celebration',
    }),
    defineField({
      name: 'plaqueOfLabel',
      title: 'Plaque: Counter Total',
      description: 'Beside each count, small, e.g. "of {total}". Variable: {total}',
      type: 'string',
      initialValue: 'of {total}',
      group: 'celebration',
    }),
    defineField({
      name: 'weekCompleteState',
      title: 'Week Kept',
      description:
        "Beside the week badge on the board, under the program's lead tile. Variables: {week}, {program}, {theme}, {days}",
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'weekBoardOverline',
      title: 'Week Kept: Board Label',
      description: 'Above the pop-up page, e.g. "{program} · your board". Variable: {program}',
      type: 'string',
      initialValue: '{program} · your board',
      group: 'celebration',
    }),
    defineField({
      name: 'programCompleteEventState',
      title: 'Program Complete (Night)',
      description:
        'Under the open book. The button goes to Profile, e.g. "See how you\'ve changed". Variables: {program}, {total}',
      type: 'screenState',
      group: 'celebration',
    }),
    defineField({
      name: 'finaleBoardLabel',
      title: 'Program Complete: Board (Screen Reader)',
      description: 'The finished board, read as one element. Variable: {total}',
      type: 'string',
      initialValue: '{total} days, every one kept',
      group: 'celebration',
    }),
    defineField({
      name: 'finaleBookCaption',
      title: 'Program Complete: Book Caption',
      description:
        'Under the book while its pages turn, counting the weeks, e.g. "Week {week}". Variable: {week}',
      type: 'string',
      initialValue: 'Week {week}',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationContinueCta',
      title: 'Celebration "Continue"',
      description: 'Shown when another celebration (or the week-one paywall) follows.',
      type: 'string',
      initialValue: 'Continue',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationFinalCta',
      title: 'Celebration "Done"',
      description: 'Shown on the last celebration of a day or a week.',
      type: 'string',
      initialValue: 'Done',
      group: 'celebration',
    }),
    defineField({
      name: 'celebrationErrorState',
      title: 'Celebration Error',
      description:
        'When a celebration cannot be drawn. Say the day is still kept. The button goes back to Today and is the only way out — always give it a label.',
      type: 'screenState',
      group: 'celebration',
    }),

    // ── States ──────────────────────────────────────────────────────
    defineField({
      name: 'errorState',
      title: 'Load Failed',
      description: 'Network or server error. The button retries.',
      type: 'screenState',
      group: 'states',
    }),
    defineField({
      name: 'loadFailedNotice',
      title: 'Retry Failed Notice',
      description: 'Above "Try again" when the retry fails too.',
      type: 'string',
      initialValue: "Still couldn't load. Your streak is safe.",
      group: 'states',
    }),
    defineField({
      name: 'noProgramState',
      title: 'No Active Program',
      description: 'The button takes the user back to the first quiz question.',
      type: 'screenState',
      group: 'states',
    }),
    defineField({
      name: 'noActionState',
      title: 'Missing Action',
      description:
        'Shown when the day maps to an action that does not exist in Sanity. Write this for users.',
      type: 'screenState',
      group: 'states',
    }),
  ],
  preview: {prepare: () => ({title: 'Today Page'})},
})
