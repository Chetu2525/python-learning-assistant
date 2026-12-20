export interface SuggestedPrompt {
  id: string;
  label: string;
  prompt: string;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'variables',
    label: 'Explain variables simply',
    prompt: 'Explain Python variables and data types with a simple example.',
  },
  {
    id: 'loops',
    label: 'for vs while loop',
    prompt: 'What is the difference between a for loop and a while loop in Python?',
  },
  {
    id: 'keyerror',
    label: 'How do I fix a KeyError?',
    prompt: 'How do I fix a KeyError safely when reading from a Python dictionary?',
  },
  {
    id: 'debug-code',
    label: 'Explain this Python code',
    prompt: `Please explain what this Python code does line by line:\n\ndef greet(name):\n    return f"Hello, {name}!"\n\nfor student in ["Asha", "Ravi"]:\n    print(greet(student))`,
  },
  {
    id: 'zero-div',
    label: 'Debug ZeroDivisionError',
    prompt: `I got this error:\nZeroDivisionError: division by zero\n\nHow can I fix it safely?`,
  },
];
