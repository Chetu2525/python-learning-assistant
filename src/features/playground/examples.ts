export interface PlaygroundExample {
  id: string;
  label: string;
  code: string;
}

export const PLAYGROUND_EXAMPLES: PlaygroundExample[] = [
  {
    id: 'hello',
    label: 'Hello World',
    code: `print("Hello, PyLearn AI!")`,
  },
  {
    id: 'variables',
    label: 'Variables & Data Types',
    code: `name = "Chetana"
age = 20
height = 5.6
is_learning = True

print(f"Name: {name} ({type(name).__name__})")
print(f"Age: {age} ({type(age).__name__})")
print(f"Height: {height} ({type(height).__name__})")
print(f"Learning Python: {is_learning} ({type(is_learning).__name__})")`,
  },
  {
    id: 'conditions',
    label: 'Conditions (if / elif / else)',
    code: `score = 84

if score >= 90:
    grade = "A"
elif score >= 75:
    grade = "B"
elif score >= 60:
    grade = "C"
else:
    grade = "Needs Practice"

print(f"Score: {score} -> Grade: {grade}")`,
  },
  {
    id: 'loops',
    label: 'Loops (for & while)',
    code: `print("Counting with a for loop:")
for i in range(1, 6):
    print(f"  Step {i}")

print("\\nCountdown with a while loop:")
count = 3
while count > 0:
    print(f"  {count}...")
    count -= 1
print("  Go!")`,
  },
  {
    id: 'functions',
    label: 'Functions',
    code: `def greet(name):
    return f"Hello, {name}! Welcome to Python."

def add_numbers(a, b):
    return a + b

print(greet("Learner"))
print("5 + 7 =", add_numbers(5, 7))`,
  },
  {
    id: 'fibonacci',
    label: 'Fibonacci Generator',
    code: `def fibonacci(limit: int):
    a, b = 0, 1
    while a < limit:
        yield a
        a, b = b, a + b

seq = list(fibonacci(50))
print("Fibonacci sequence:", seq)
print(f"Count: {len(seq)} numbers")`,
  },
  {
    id: 'error',
    label: 'ZeroDivisionError Demo',
    code: `def average(total: float, count: int) -> float:
    return total / count

print(average(100.0, 0))`,
  },
];

export const DEFAULT_EXAMPLE_ID = 'hello';

export function getExampleById(id: string): PlaygroundExample {
  return PLAYGROUND_EXAMPLES.find((ex) => ex.id === id) ?? PLAYGROUND_EXAMPLES[0];
}
