export interface ReviewSample {
  id: string;
  label: string;
  code: string;
}

export const REVIEW_SAMPLES: ReviewSample[] = [
  {
    id: 'mutable-and-division',
    label: 'Mutable Default & Division',
    code: `def add_student(name, roster=[]):
    roster.append(name)
    return roster

def average_score(scores):
    total = 0
    for s in scores:
        total += s
    return total / len(scores)`,
  },
  {
    id: 'loop-accumulator',
    label: 'Loop & Sum Function',
    code: `def sum_even(numbers):
    total = 0
    for num in numbers:
        if num % 2 == 0:
            total = total + num
    return total

print(sum_even([1, 2, 3, 4, 5, 6]))`,
  },
  {
    id: 'dict-lookup',
    label: 'Dictionary Lookup',
    code: `def get_score(scores, student):
    return scores[student]

grades = {"Asha": 92, "Ravi": 85}
print(get_score(grades, "Neha"))`,
  },
  {
    id: 'syntax-demo',
    label: 'Missing Colon Bug',
    code: `def check_age(age)
    if age >= 18:
        return "Adult"
    else:
        return "Minor"`,
  },
];

export const DEFAULT_REVIEW_SAMPLE_ID = 'mutable-and-division';

export function getReviewSampleById(id: string): ReviewSample {
  return REVIEW_SAMPLES.find((sample) => sample.id === id) ?? REVIEW_SAMPLES[0];
}
