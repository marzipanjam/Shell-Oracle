export interface DbtQuestion {
  id: number;
  factor: string;
  prompt: string;
  reflectionHint: string;
}

export interface DbtIntensityLevel {
  cents: number;
  title: string;
  stance: string;
  guidance: string;
}

export const DBT_ATTRIBUTION = {
  skillName: 'The Dime Game',
  module: 'Interpersonal Effectiveness',
  creator: 'Dr. Marsha M. Linehan',
  source: 'DBT® Skills Training Handouts and Worksheets',
  summary:
    'In Dialectical Behavior Therapy (DBT), the Dime Game helps take emotional guesswork out of assertiveness by weighing ten practical factors—worth 10¢ each—to gauge whether and how strongly to make a request.',
  wiseMindNote:
    'Dr. Linehan emphasizes that your total tally is a starting guide, not a rigid rule. Pause and check your Wise Mind: if one single factor (such as personal safety, timing, or deep self-respect) carries overriding weight, adjust your approach accordingly.',
};

export const DBT_QUESTIONS: DbtQuestion[] = [
  {
    id: 1,
    factor: 'Capability',
    prompt: 'Is this person actually able to give or do what I want?',
    reflectionHint:
      'Consider whether they have the time, resources, knowledge, or capacity to say yes right now.',
  },
  {
    id: 2,
    factor: 'Priorities',
    prompt:
      'Is getting what I want more important than keeping smooth harmony in this relationship?',
    reflectionHint:
      'Ask yourself if pressing this issue matters more than avoiding temporary friction.',
  },
  {
    id: 3,
    factor: 'Self-Respect',
    prompt: 'Will asking this question help me feel competent and self-respecting?',
    reflectionHint:
      'Notice whether speaking up aligns with your core values and self-worth, regardless of their answer.',
  },
  {
    id: 4,
    factor: 'Rights',
    prompt:
      'Is the person required by law, agreement, or moral fairness to give or consider what I am asking?',
    reflectionHint:
      'Think about whether this is a basic right, clear boundary, or fair expectation.',
  },
  {
    id: 5,
    factor: 'Authority',
    prompt: 'Am I responsible for directing this person, or is it my place to ask?',
    reflectionHint:
      'Reflect on your role—parent, partner, coworker, friend, or peer—and whether the ask fits that role.',
  },
  {
    id: 6,
    factor: 'Relationship',
    prompt: 'Is what I want to ask appropriate to our current relationship?',
    reflectionHint:
      'Consider the level of trust, closeness, and shared expectations between the two of you.',
  },
  {
    id: 7,
    factor: 'Long-Term Goals',
    prompt: 'Is asking this important for my long-term goals or well-being?',
    reflectionHint:
      'Look ahead weeks or months—will staying silent hold back something important for your future?',
  },
  {
    id: 8,
    factor: 'Give & Take',
    prompt: 'Do I give as much as I get in this relationship?',
    reflectionHint:
      'Check the balance of mutual care and effort—have you also been showing up for them?',
  },
  {
    id: 9,
    factor: 'Facts & Clarity',
    prompt: 'Do I know clearly what I want, and do I have the facts to support my question?',
    reflectionHint:
      'Make sure your question is specific and grounded in observations rather than assumptions.',
  },
  {
    id: 10,
    factor: 'Timing',
    prompt: 'Is this a good time and a receptive moment to ask?',
    reflectionHint:
      'Gauge whether the other person is calm, attentive, and not overwhelmed by an unrelated crisis.',
  },
];

export const DBT_INTENSITY_SCALE: DbtIntensityLevel[] = [
  {
    cents: 0,
    title: "Don't ask; don't even hint",
    stance: 'Hold back and practice acceptance',
    guidance:
      'None of the situational factors currently support making this request. Let it go for now, use radical acceptance, or wait until key conditions—like timing or clarity—shift.',
  },
  {
    cents: 10,
    title: 'Wait or hint only very lightly',
    stance: 'Test the waters softly',
    guidance:
      'Support for asking is minimal. Consider pausing before bringing it up, or only mention the general topic lightly and drop it immediately if they seem unreceptive.',
  },
  {
    cents: 20,
    title: 'Hint indirectly; accept a no',
    stance: 'Low-pressure mention',
    guidance:
      'You can float the idea gently without putting them on the spot. If they hesitate or decline, accept their response easily without pushing.',
  },
  {
    cents: 30,
    title: 'Hint openly; take no for an answer',
    stance: 'Open but relaxed',
    guidance:
      'Share what you are hoping for openly in conversation, while making it effortless for them to say no without awkwardness.',
  },
  {
    cents: 40,
    title: 'Ask tentatively; take no for an answer',
    stance: 'Gentle direct question',
    guidance:
      'Ask the question directly in a soft, curious tone. Keep the stakes low and gracefully accept their answer if it is no.',
  },
  {
    cents: 50,
    title: 'Ask gracefully, but accept no',
    stance: 'Balanced and polite',
    guidance:
      'Half of the factors align in your favor. Ask clearly, warmly, and respectfully—and honor their boundary cleanly if they cannot meet the request.',
  },
  {
    cents: 60,
    title: 'Ask confidently; accept a thoughtful no',
    stance: 'Clear and self-assured',
    guidance:
      'The context leans toward asking. Express your question plainly without apologizing for bringing it up, while staying open to an honest no.',
  },
  {
    cents: 70,
    title: 'Ask confidently; gently resist a quick no',
    stance: 'Steady advocacy',
    guidance:
      'Strong factors back your question. Ask clearly, and if met with a reflexive refusal, stay calm and ask a clarifying follow-up or explore alternatives.',
  },
  {
    cents: 80,
    title: 'Ask firmly; resist no and stay grounded',
    stance: 'Firm assertiveness',
    guidance:
      'Most factors strongly support speaking up. State what you need directly, hold your ground against dismissiveness, and stay engaged in finding a solution.',
  },
  {
    cents: 90,
    title: 'Ask firmly; insist and negotiate',
    stance: 'High conviction',
    guidance:
      'Nearly every DBT factor points toward making this ask. Be clear, firm, and persistent—negotiate workable terms rather than backing down prematurely.',
  },
  {
    cents: 100,
    title: "Ask firmly; don't take no for an answer",
    stance: 'Maximum assertiveness',
    guidance:
      'All ten factors align. Stand firmly behind your question, boundary, or right, and continue advocating and negotiating until your core need is addressed.',
  },
];

export function getAssessmentForCents(totalCents: number): DbtIntensityLevel {
  const clamped = Math.max(0, Math.min(100, Math.round(totalCents / 10) * 10));
  return (
    DBT_INTENSITY_SCALE.find((item) => item.cents === clamped) ??
    DBT_INTENSITY_SCALE[0]
  );
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
