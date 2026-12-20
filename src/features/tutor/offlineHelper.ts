/**
 * Honest rule-based fallback helper used ONLY when the local Ollama proxy/model
 * is unavailable. Gives genuinely helpful beginner guidance for core Python topics,
 * common tracebacks, and pasted Python code snippets.
 */

interface TopicReply {
  keywords: string[];
  reply: string;
}

const ERROR_GUIDES: TopicReply[] = [
  {
    keywords: ['keyerror'],
    reply: `A **KeyError** happens when you look up a dictionary key that does not exist.

- Use \`dict.get(key, default)\` for a safe lookup that won't crash.
- Or check \`if key in data:\` before reading it.

\`\`\`python
scores = {"loops": 90, "vars": 85}

# Safe lookup — returns 0 instead of crashing
print(scores.get("functions", 0))

# Or check first
if "functions" in scores:
    print(scores["functions"])
\`\`\``,
  },
  {
    keywords: ['zerodivisionerror', 'division by zero', 'divide by zero'],
    reply: `A **ZeroDivisionError** means your code tried to divide a number by \`0\`.

- Check the denominator before dividing with \`/\`, \`//\`, or \`%\`.

\`\`\`python
def safe_average(total, count):
    if count == 0:
        return 0
    return total / count

print(safe_average(100, 0))  # 0
print(safe_average(100, 4))  # 25.0
\`\`\``,
  },
  {
    keywords: ['syntaxerror', 'unterminated string', 'invalid syntax'],
    reply: `A **SyntaxError** means Python could not understand the structure of a line.

- Check for missing colons (\`:\`) after \`if\`, \`elif\`, \`else\`, \`for\`, \`while\`, or \`def\`.
- Make sure every quote (\`"\` or \`'\`) and parenthesis \`()\` is closed properly.
- Remember to use \`==\` for comparisons and \`=\` for assignment.

\`\`\`python
# Fixed example
name = "Chetana"
if name == "Chetana":
    print("Welcome!")
\`\`\``,
  },
  {
    keywords: ['indentationerror', 'unexpected indent', 'expected an indented'],
    reply: `An **IndentationError** happens because Python uses leading spaces (usually **4 spaces**) to group code blocks.

- Indent lines inside \`if\`, \`for\`, \`while\`, and \`def\`.
- Keep all lines in the same block aligned identically.

\`\`\`python
for i in range(3):
    print("Inside loop:", i)
print("Outside loop")
\`\`\``,
  },
  {
    keywords: ['nameerror', 'is not defined'],
    reply: `A **NameError** means Python saw a variable or function name that has not been created yet (or has a typo).

- Check spelling and capitalization (\`age\` and \`Age\` are different names).
- Make sure you define the variable or function *before* using it.

\`\`\`python
greeting = "Hello!"
print(greeting)  # Defined first, so no NameError
\`\`\``,
  },
  {
    keywords: ['typeerror'],
    reply: `A **TypeError** happens when you combine incompatible data types or pass the wrong number of arguments to a function.

- Use \`str()\`, \`int()\`, or \`float()\` to convert values when needed.

\`\`\`python
age = 20
print("Age: " + str(age))   # Convert int to str
print(f"Age: {age}")        # Or use an f-string
\`\`\``,
  },
  {
    keywords: ['indexerror', 'out of range'],
    reply: `An **IndexError** means you tried to access a list position that does not exist.

- List indices start at \`0\` and end at \`len(items) - 1\`.
- Use \`items[-1]\` to safely get the last item of a non-empty list.

\`\`\`python
colors = ["red", "green", "blue"]
print(colors[0])   # red
print(colors[-1])  # blue
\`\`\``,
  },
  {
    keywords: ['valueerror'],
    reply: `A **ValueError** means the data type is right, but the value itself cannot be used (for example \`int("abc")\`).

- Validate user strings with \`.isdigit()\` or handle conversion with \`try / except\`.

\`\`\`python
text = "42"
if text.isdigit():
    number = int(text)
    print(number + 1)
\`\`\``,
  },
];

const TOPIC_GUIDES: TopicReply[] = [
  {
    keywords: ['variable', 'data type', 'int', 'float', 'string', 'bool'],
    reply: `A **variable** stores a value so you can reuse it later. Python automatically picks the right data type:

- \`int\` for whole numbers (e.g. \`20\`)
- \`float\` for decimals (e.g. \`5.6\`)
- \`str\` for text inside quotes (e.g. \`"Chetana"\`)
- \`bool\` for \`True\` or \`False\`

\`\`\`python
name = "Chetana"
age = 20
height = 5.6
is_learning = True

print(f"{name} is {age} years old.")
\`\`\``,
  },
  {
    keywords: ['for loop', 'while loop', 'loop', 'range('],
    reply: `Python has two main loops:

- **\`for\` loop:** Best when you know how many times to repeat or want to visit each item in a sequence.
- **\`while\` loop:** Best when you want to keep repeating while a condition stays \`True\`.

\`\`\`python
# for loop with range
for step in range(1, 4):
    print("Step", step)

# while loop countdown
count = 3
while count > 0:
    print(count)
    count -= 1
\`\`\``,
  },
  {
    keywords: ['if', 'elif', 'else', 'condition'],
    reply: `**Conditional statements** let your program make decisions based on \`True\` / \`False\` checks.

- Python checks \`if\`, then each \`elif\`, and finally runs \`else\` if nothing matched.

\`\`\`python
score = 78
if score >= 90:
    print("Grade A")
elif score >= 60:
    print("Passed")
else:
    print("Keep practicing")
\`\`\``,
  },
  {
    keywords: ['function', 'def ', 'return'],
    reply: `A **function** is a reusable block of code defined with \`def\`.

- **Parameters** are inputs inside the parentheses.
- **\`return\`** sends a result back to the caller (unlike \`print()\`, which only displays text).

\`\`\`python
def greet(name):
    return f"Hello, {name}!"

message = greet("Learner")
print(message)
\`\`\``,
  },
  {
    keywords: ['list', 'tuple'],
    reply: `Both **lists** and **tuples** store ordered items, but:

- **Lists \`[ ]\`** are **mutable** — you can add, remove, or update items.
- **Tuples \`( )\`** are **immutable** — fixed after creation.

\`\`\`python
fruits = ["apple", "banana"]
fruits.append("mango")  # Lists can change

coords = (10, 20)       # Tuples stay fixed
print(fruits, coords[0])
\`\`\``,
  },
  {
    keywords: ['dict', 'dictionary', 'set'],
    reply: `**Dictionaries** map keys to values, while **sets** keep only unique items.

- Use \`.get(key, default)\` to avoid \`KeyError\`.
- Use \`set()\` (not \`{}\`) for an empty set.

\`\`\`python
student = {"name": "Asha", "score": 88}
print(student.get("score", 0))

unique_nums = {1, 2, 2, 3}
print(unique_nums)  # {1, 2, 3}
\`\`\``,
  },
];

function summarizePastedCode(prompt: string): string | null {
  const looksLikeCode =
    /\b(def |for |while |if |elif |else:|print\(|return |import |class )/.test(prompt);
  if (!looksLikeCode) return null;

  const observations: string[] = [];
  const fnMatch = /\bdef\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/.exec(prompt);
  if (fnMatch) {
    const params = fnMatch[2].trim();
    observations.push(
      `Defines a reusable function \`${fnMatch[1]}(${params})\`${
        params ? ` taking input \`${params}\`` : ' with no parameters'
      }.`,
    );
  }
  if (/\breturn\b/.test(prompt)) {
    observations.push('Uses `return` to send a computed value back to the caller.');
  }
  if (/\bfor\s+\w+\s+in\b/.test(prompt)) {
    observations.push('Uses a `for` loop to repeat actions for each item in a sequence.');
  }
  if (/\bwhile\b/.test(prompt)) {
    observations.push('Uses a `while` loop that repeats as long as its condition stays `True`.');
  }
  if (/\bif\b/.test(prompt)) {
    observations.push('Includes an `if` decision block to run code only when a condition is `True`.');
  }
  if (/\bprint\s*\(/.test(prompt)) {
    observations.push('Calls `print()` to display output in the console.');
  }
  if (/\bclass\s+[A-Za-z_]/.test(prompt)) {
    observations.push('Defines a Python `class` blueprint for creating objects.');
  }

  if (observations.length === 0) return null;

  return `Here is a quick beginner walkthrough of the Python code you pasted:

${observations.map((item) => `- ${item}`).join('\n')}

Tip: You can copy this snippet into the **Code Playground** tab to run it live with Pyodide and inspect the exact output.`;
}

export function generateOfflineTutorReply(userPrompt: string): string {
  const lower = userPrompt.toLowerCase();

  for (const guide of ERROR_GUIDES) {
    if (guide.keywords.some((kw) => lower.includes(kw))) {
      return `${guide.reply}\n\n*Answered in **Offline Helper Mode** because local Ollama (\`qwen2.5-coder:3b\`) is not currently connected.*`;
    }
  }

  const codeWalkthrough = summarizePastedCode(userPrompt);
  if (codeWalkthrough) {
    return `${codeWalkthrough}\n\n*Answered in **Offline Helper Mode** — connect local Ollama (\`qwen2.5-coder:3b\`) for full line-by-line AI explanations.*`;
  }

  for (const guide of TOPIC_GUIDES) {
    if (guide.keywords.some((kw) => lower.includes(kw))) {
      return `${guide.reply}\n\n*Answered in **Offline Helper Mode** because local Ollama (\`qwen2.5-coder:3b\`) is not currently connected.*`;
    }
  }

  return `I am currently running in **Offline Helper Mode** (local Ollama with \`qwen2.5-coder:3b\` is not reachable).

Here is what I can help with right now offline:
- Core topics: **variables**, **data types**, **conditions**, **loops**, **functions**, **lists/tuples**, and **dictionaries/sets**.
- Common errors: \`SyntaxError\`, \`IndentationError\`, \`NameError\`, \`TypeError\`, \`ZeroDivisionError\`, \`KeyError\`, \`IndexError\`, and \`ValueError\`.
- Basic walkthroughs when you paste Python code using \`def\`, \`for\`, \`while\`, \`if\`, or \`print()\`.

To enable live local AI replies, install Ollama, run \`ollama pull qwen2.5-coder:3b\`, and start the local proxy with \`npm run server\`.`;
}
