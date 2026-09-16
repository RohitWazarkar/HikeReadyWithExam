// -----------------------------------------------------------------------------
// Import "MASTER YOUR LOGIC BUILDING (Before Starting DSA)" by CodeWithNishchal
// into HikeReady as a practice set.
//
// This source is a PRACTICE SHEET (problem statements only, no solutions), so
// each problem becomes a question where:
//   bodyMd   -> the problem statement
//   answerMd -> a short HINT / approach to guide the learner (not a full answer)
//   difficulty -> derived from the level marker (🟢 Easy, 🟡/🟠 Medium, 🔴 Hard)
//
// Everything lands in a new "Logic Building" category, with the 6 PHASES as
// topics. Idempotent: skips any question whose slug already exists.
// Slug prefix: "lb-".
//
// Usage:  node scripts/import-logic-building.mjs
// -----------------------------------------------------------------------------

import { jsonDb as db } from "../lib/jsonDb.js";

const CATEGORY_NAME = "Logic Building";
const CATEGORY_SLUG = "logic-building";
const CATEGORY_DESC =
  "Build core programming logic before DSA: conditionals, loops, recursion, arrays, strings & mixed challenges (practice set by CodeWithNishchal).";
const SECTION_ID = "sec_interview";
const DOMAIN_ID = "dom_it";

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[’'`*_>#|"()→↔×.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// Short hint generator: picks a relevant nudge from keywords, else a generic one.
function hintFor(text) {
  const t = text.toLowerCase();
  const rules = [
    [/leap year/, "A year is a leap year if divisible by 4, except centuries which must be divisible by 400."],
    [/palindrome/, "Reverse it (or use two pointers from both ends) and compare with the original."],
    [/prime/, "Check divisibility from 2 up to the square root of the number; any divisor means not prime."],
    [/armstrong/, "Sum each digit raised to the power of the digit-count; compare to the original number."],
    [/perfect number/, "Sum all proper divisors (excluding the number itself) and check if it equals the number."],
    [/fibonacci/, "Each term is the sum of the previous two; start from 0 and 1."],
    [/factorial/, "Multiply all integers from 1 to n; the recursive base case is factorial(0) = 1."],
    [/gcd|hcf/, "Use Euclid's algorithm: gcd(a, b) = gcd(b, a % b) until b becomes 0."],
    [/lcm/, "LCM(a, b) = (a * b) / GCD(a, b)."],
    [/anagram/, "Count character frequencies in both strings (or sort both) and compare."],
    [/rotation/, "s1 and s2 are rotations if s2 is a substring of s1 + s1 (and lengths match)."],
    [/reverse/, "Walk from the end to the start, or swap with two pointers moving inward."],
    [/vowel/, "Check membership against the set {a, e, i, o, u}, case-insensitively."],
    [/frequency|appears|occurrence|duplicate/, "Use a counting map/array keyed by the value or character."],
    [/second largest|second smallest/, "Track two running values in a single pass instead of sorting."],
    [/quadrant/, "Compare the signs of x and y to decide the quadrant; handle axis/origin cases."],
    [/triangle/, "Valid if the sum of any two sides is greater than the third; classify by equal sides."],
    [/pythagorean/, "Sort the three values; check if a^2 + b^2 == c^2 for the largest c."],
    [/median/, "The median of three is the value that is neither the max nor the min."],
    [/fizz|buzz/, "Test divisibility by 15 first, then 3, then 5, else print the number."],
    [/grade/, "Use ordered if-else ranges from highest to lowest boundary."],
    [/sorted/, "Scan once comparing each element with its neighbor."],
    [/rotate/, "Save the boundary element, shift the rest, then place the saved element back."],
    [/pattern|stars|pascal/, "Use nested loops: outer for rows, inner for columns; relate counts to the row index."],
    [/recursion|recursively/, "Define a base case that stops the recursion, then reduce the problem toward it."],
    [/binary/, "Repeatedly divide by 2 and collect remainders in reverse order."],
    [/pairs?.*sum|sum.*equal/, "Use a hash set of seen values, or two pointers on a sorted array."],
    [/common element|intersection/, "Put one array in a Set, then scan the other for matches."],
    [/zeros? to the end|shift all zeros/, "Keep a write-pointer for non-zero values, then fill the rest with zeros."],
    [/title case|capitalize/, "Split into words, uppercase the first letter of each, lowercase the rest."],
    [/word/, "Split the sentence on whitespace and process the resulting word array."],
  ];
  for (const [re, hint] of rules) {
    if (re.test(t)) return hint;
  }
  return "Break the problem into small steps, dry-run it on a tiny example, then translate each step into code.";
}

// bodyMd + answerMd builder.
function makeMd(statement) {
  const body = statement.trim();
  const answer = `## Practice Problem\n${body}\n\n## Hint\n${hintFor(body)}\n\n> This is a logic-building practice question — try to solve it yourself first, then check your approach against the hint.`;
  return { body, answer };
}

// -----------------------------------------------------------------------------
// The problems, grouped by PHASE (topic). Each phase has sub-groups (levels /
// categories) that carry a difficulty. We flatten them into questions.
// difficulty: "Easy" | "Medium" | "Hard".
// -----------------------------------------------------------------------------
const PHASES = [
  {
    topic: "Phase 1 - Conditional Thinking",
    groups: [
      {
        difficulty: "Easy",
        items: [
          "Take a number and print whether it's positive, negative, or zero.",
          "Check if a number is even or odd.",
          "Check if a number is divisible by 5.",
          "Check if a number is divisible by both 3 and 5.",
          "Check if a given year is a leap year.",
          "Take two numbers and print the larger one.",
          "Take three numbers and print the largest.",
          "Take a temperature value and print \"Cold\", \"Warm\", or \"Hot\" using range conditions.",
          "Take a character and check if it's a vowel or consonant.",
          "Take a character and check whether it's uppercase, lowercase, a digit, or a special character.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Take three sides and check if they form a valid triangle.",
          "If the sides form a valid triangle, determine whether it is equilateral, isosceles, or scalene.",
          "Take marks (0-100) and print the corresponding grade (A/B/C/D/F).",
          "Check if one of two given numbers is a multiple of the other.",
          "Take the hour of the day (0-23) and print \"Good Morning\", \"Good Afternoon\", \"Good Evening\", or \"Good Night\".",
          "Check voting eligibility for a given age (18+).",
          "Take two numbers and determine whether both are even, both are odd, or one is even and one is odd.",
          "Take an alphabet character and check if it lies between 'a' and 'm' or 'n' and 'z'.",
          "Take a day number (1-7) and print the corresponding day name.",
          "Take a month number (1-12) and print the number of days in that month (ignore leap years).",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Take a 3-digit number and check if all digits are distinct.",
          "Take a 3-digit number and determine if the middle digit is the largest, smallest, or neither.",
          "Take a 4-digit number and check if the first and last digits are equal.",
          "Check whether a given integer is single-digit, double-digit, or multi-digit.",
          "Check if a number is a multiple of 7 or ends with 7.",
          "Take coordinates (x, y) and determine which quadrant the point lies in.",
          "Check if an amount can be evenly divided into 2000, 500, and 100 currency notes.",
          "Check if a number lies within the range [100, 999].",
          "Take two angles of a triangle and compute the third angle.",
          "Check whether a number is a perfect square (without using the square root function).",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Take a character and check if it is a letter, a digit, or neither.",
          "Take a number and print \"Fizz\" if divisible by 3, \"Buzz\" if divisible by 5, and \"FizzBuzz\" if divisible by both.",
          "Take three numbers and print the median value (neither maximum nor minimum).",
          "Take 24-hour time (hours and minutes) and print whether it is AM or PM.",
          "Take income and age, and check if eligible for tax (age > 18 and income > 5 L).",
          "Take two numbers and check if both are positive and their sum is less than 100.",
          "Take a single digit (0-9) and print its word form (\"Zero\" to \"Nine\").",
          "Take a weekday number (1-7) and determine if it is a weekday or weekend.",
          "Take electricity units consumed and calculate the bill as per slabs (using if-else).",
          "Take a password string and check basic rules (length >= 8 and contains at least one digit).",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Take coordinates (x, y) and check if the point lies on the X-axis, Y-axis, or at the origin.",
          "Take three numbers and check if they can form a Pythagorean triplet.",
          "Take day and month and check if it forms a valid calendar date (ignoring leap years).",
          "Take time (hours and minutes) and print the smaller angle between the hour and minute hands.",
          "Take three numbers and check if they are in arithmetic progression.",
          "Take three numbers and check if they are in geometric progression.",
          "Take a 3-digit number and check if the sum of the first and last digit equals the middle digit.",
          "Take an integer (1-9999) and check if the sum of its digits is greater than the product of its digits.",
          "Take two dates (day and month) and determine which one comes first in the calendar.",
          "Take a year and print the corresponding century (e.g., \"19th century\", \"20th century\").",
        ],
      },
    ],
  },
  {
    topic: "Phase 2 - Looping & Patterns",
    groups: [
      {
        difficulty: "Easy",
        items: [
          "Print numbers from 1 to 10.",
          "Print all even numbers between 1 and 100.",
          "Print all odd numbers between 1 and 100.",
          "Print numbers from 10 down to 1.",
          "Print the table of a given number (n x 1 to n x 10).",
          "Print the sum of first n natural numbers.",
          "Print the sum of all even numbers up to n.",
          "Print the sum of all odd numbers up to n.",
          "Print the factorial of a given number.",
          "Print the product of digits of a given number.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Count the number of digits in a given number.",
          "Print the reverse of a given number.",
          "Check if a number is a palindrome.",
          "Find the sum of digits of a number.",
          "Check if a number is an Armstrong number.",
          "Check if a number is a perfect number.",
          "Print all prime numbers between 1 and 100.",
          "Check if a number is prime or not.",
          "Print Fibonacci series up to n terms.",
          "Print sum of first n terms of Fibonacci series.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Print the squares of numbers from 1 to n.",
          "Print cubes of numbers from 1 to n.",
          "Print all numbers between a and b divisible by 7.",
          "Find HCF (GCD) of two numbers using loops.",
          "Find LCM of two numbers using loops.",
          "Print all factors of a given number.",
          "Find the sum of all factors of a number.",
          "Check if a number is a strong number (sum of factorials of digits = number).",
          "Print first n terms of an arithmetic progression (a, d).",
          "Print first n terms of a geometric progression (a, r).",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Print all numbers whose sum of digits is even (1-100).",
          "Count how many numbers between 1-500 are divisible by 7 but not by 5.",
          "Print all numbers that are palindromes between 1-500.",
          "Print numbers between 1-100 whose digits add up to a multiple of 3.",
          "Find the smallest and largest digit in a given number.",
          "Print all numbers from 1-n whose binary representation has an even number of 1s.",
          "Print a pattern where each row i prints i*i.",
          "Print factorial of each number from 1 to n.",
          "Print the sum of all odd digits and even digits separately in a number.",
          "Take 5 numbers as input. If the user enters 0, skip it using continue. At the end, print the sum of all non-zero numbers entered.",
        ],
      },
    ],
  },
  {
    topic: "Phase 3 - Recursion",
    groups: [
      {
        difficulty: "Easy",
        items: [
          "Print numbers from 1 to n using recursion.",
          "Print numbers from n down to 1 using recursion.",
          "Print only even numbers from 1 to n recursively.",
          "Print only odd numbers from 1 to n recursively.",
          "Print sum of first n natural numbers recursively.",
          "Print factorial of a number recursively.",
          "Calculate power of a number (x^n) using recursion.",
          "Find nth Fibonacci number recursively.",
          "Print Fibonacci series up to n terms recursively.",
          "Find sum of digits of a number recursively.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Count the number of digits in a number recursively.",
          "Reverse a number recursively.",
          "Check if a number is a palindrome using recursion.",
          "Find product of digits of a number recursively.",
          "Find GCD (HCF) of two numbers using Euclid's algorithm recursively.",
          "Convert a number to binary recursively.",
          "Print digits of a number in words recursively (e.g., 123 -> \"one two three\").",
          "Calculate the sum of first n even numbers recursively.",
          "Calculate the sum of first n odd numbers recursively.",
          "Find nCr (Combination formula) recursively using Pascal's relation.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Print a line of n stars recursively.",
          "Print a square of stars recursively (n x n).",
          "Print a triangle of stars recursively (top-down).",
          "Print a triangle of stars recursively (bottom-up).",
          "Print pattern of numbers recursively (1 to n each row).",
          "Print reverse triangle pattern recursively.",
          "Print multiplication table of n recursively.",
          "Print numbers in increasing and decreasing order in same function.",
          "Print sum of series 1 + 2 + 3 + ... + n recursively and display each step.",
          "Print pattern of characters (A, AB, ABC, ...) recursively.",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Reverse a string using recursion.",
          "Check if a string is palindrome using recursion.",
          "Count vowels in a string recursively.",
          "Remove all spaces from a string recursively.",
          "Replace all occurrences of a character (say 'a' -> 'x') recursively.",
          "Remove all occurrences of a character from a string recursively.",
          "Print all characters of a string one by one recursively.",
          "Print the string in reverse order recursively (without using loops).",
          "Convert a string to uppercase recursively.",
          "Count consonants and vowels separately using recursion.",
        ],
      },
    ],
  },
  {
    topic: "Phase 4 - Basic Arrays",
    groups: [
      {
        difficulty: "Easy",
        items: [
          "Input n and take n integers into an array; print them.",
          "Find the sum of all elements in an array.",
          "Find the average of array elements.",
          "Find the maximum element in an array.",
          "Find the minimum element in an array.",
          "Count how many elements are positive, negative, or zero.",
          "Count how many elements are even and odd.",
          "Find the index of the maximum element.",
          "Find the index of the minimum element.",
          "Take n elements and print only those greater than a given value k.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Input an element x - check if it exists in the array.",
          "Count how many times a given element appears.",
          "Find the first occurrence of a given number.",
          "Find the last occurrence of a given number.",
          "Check if all elements in an array are unique.",
          "Find the sum of even elements only.",
          "Find the sum of odd elements only.",
          "Find the count of prime numbers in the array.",
          "Count how many numbers are divisible by 3 and 5 both.",
          "Count how many elements are perfect squares.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Create a new array containing squares of all numbers.",
          "Create a new array containing only even elements.",
          "Replace every negative number with 0.",
          "Replace all even numbers with 1 and all odd with 0.",
          "Swap the first and last elements of the array.",
          "Reverse an array (without using built-in reverse).",
          "Rotate an array by one position to the left.",
          "Rotate an array by one position to the right.",
          "Swap alternate elements (1st <-> 2nd, 3rd <-> 4th, etc.).",
          "Copy one array to another manually.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Compare two arrays - check if they are equal (same elements & order).",
          "Compare two arrays - check if they contain the same elements (ignore order).",
          "Merge two arrays into a third array.",
          "Find the common elements between two arrays.",
          "Find elements that are in one array but not in the other.",
          "Count how many elements are common between two arrays.",
          "Find element-wise sum of two arrays (A[i] + B[i]).",
          "Find element-wise product of two arrays.",
          "Create a frequency array of numbers (count occurrence of each number).",
          "Print all elements that appear more than once.",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Check if the array is sorted in ascending order.",
          "Check if the array is sorted in descending order.",
          "Find the second largest element in an array.",
          "Find the second smallest element in an array.",
          "Find the difference between the largest and smallest element.",
          "Find the sum of all elements except the largest and smallest.",
          "Count how many pairs of elements have a sum equal to a given number k.",
          "Count how many elements are greater than the average of the array.",
          "Print the frequency of each distinct element.",
          "Print all unique elements (those that occur exactly once).",
        ],
      },
    ],
  },
  {
    topic: "Phase 5 - Strings",
    groups: [
      {
        difficulty: "Easy",
        items: [
          "Take a string input and print its length.",
          "Print the first and last character of a string.",
          "Convert all characters of a string to uppercase.",
          "Convert all characters of a string to lowercase.",
          "Count how many characters (excluding spaces) are in the string.",
          "Count how many words are in a sentence.",
          "Take two strings and print them concatenated.",
          "Compare two strings lexicographically (like dictionary order).",
          "Print the ASCII value of each character in a string.",
          "Check whether the string is empty or not.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Count how many vowels and consonants are in a string.",
          "Count the number of digits, letters, and special characters in a string.",
          "Count how many uppercase and lowercase letters a string has.",
          "Find the frequency of each character in a string (without using a map).",
          "Count how many spaces are there in a sentence.",
          "Count how many times a given character appears in a string.",
          "Count how many alphabets are before 'm' and after 'm' in a given string.",
          "Count how many substrings start and end with the same character (simple logic).",
          "Print how many words start with a vowel in a sentence.",
          "Count how many words end with 's'.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Reverse a string without using built-in reverse.",
          "Reverse each word in a sentence.",
          "Reverse the order of words in a sentence.",
          "Check whether a string is a palindrome.",
          "Check if two strings are the reverse of each other.",
          "Print the middle character(s) of a string.",
          "Print the second half of the string in reverse.",
          "Remove the first and last character and print the remaining string.",
          "Reverse only characters, keeping digits in place.",
          "Reverse string but skip spaces.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Remove all vowels from a string.",
          "Remove all spaces from a string.",
          "Replace all vowels with '*'.",
          "Replace all spaces with '_'.",
          "Print the string after removing all digits.",
          "Remove duplicate characters from a string.",
          "Keep only the first occurrence of each character.",
          "Remove consecutive duplicate characters (e.g., \"aaabb\" -> \"ab\").",
          "Swap case: uppercase -> lowercase and lowercase -> uppercase.",
          "Shift each character by 1 (e.g., \"abc\" -> \"bcd\").",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Print each word of a sentence on a new line.",
          "Count how many words have even length.",
          "Find the longest word in a sentence.",
          "Find the shortest word in a sentence.",
          "Swap first and last words in a sentence.",
          "Print all words that start and end with the same letter.",
          "Count how many words contain the letter 'a'.",
          "Capitalize the first letter of each word.",
          "Print the sentence in title case (first letter capital, rest lowercase).",
          "Remove extra spaces between words (normalize spacing).",
        ],
      },
    ],
  },
  {
    topic: "Phase 6 - Mixed Logical Challenges",
    groups: [
      {
        difficulty: "Medium",
        items: [
          "Print all numbers between 1 and N that are divisible by both 3 and 5.",
          "Find the sum of digits of a number (use loop).",
          "Check if a number is an Armstrong number.",
          "Print all Armstrong numbers between 1 and 1000.",
          "Find the factorial of a number using recursion.",
          "Count how many even digits a number contains.",
          "Print all prime numbers between 1 and N.",
          "Print the reverse of a number (123 -> 321).",
          "Check if a number is palindrome (121 -> true).",
          "Check if a number is perfect (sum of factors equals number).",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Check if two strings are anagrams (without using collections).",
          "Count vowels in each word of a sentence.",
          "Reverse words in a string if their length is even.",
          "Replace every vowel in a string with its position (a=1, e=2...).",
          "Print characters that appear more than once (without map).",
          "Count words that start and end with the same letter.",
          "Toggle case for every alternate word in a sentence.",
          "Check if two strings are rotations of each other.",
          "Find the word with maximum vowels in a sentence.",
          "Remove duplicate words from a sentence.",
        ],
      },
      {
        difficulty: "Medium",
        items: [
          "Find the maximum and minimum element in an array.",
          "Count how many positive, negative, and zero elements are in an array.",
          "Print all unique elements from an array.",
          "Reverse an array in-place.",
          "Shift all zeros to the end of the array.",
          "Count how many elements are even at an even index.",
          "Merge two arrays into one.",
          "Find the second largest element in an array.",
          "Rotate an array by one position to the right.",
          "Find the sum of all elements at odd indices.",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Print a multiplication table in a formatted grid (10x10).",
          "Print all pairs in an array whose sum equals a given number.",
          "Print all subarrays of a given array.",
          "Check if an array is sorted (ascending or descending).",
          "Count how many times a number appears consecutively in an array.",
          "Find all pairs of characters in a string that are the same (nested loop).",
          "Print pattern of increasing characters (A, AB, ABC...).",
          "Print Pascal's triangle up to N rows.",
          "Generate Fibonacci series up to N using recursion.",
          "Print numbers in a spiral-like pattern (conceptual dry run).",
        ],
      },
      {
        difficulty: "Hard",
        items: [
          "Given marks of students, find how many passed (>= 40).",
          "Take age inputs and count how many are adults, minors, seniors.",
          "Validate a password (at least one uppercase, lowercase, digit, special char).",
          "Simulate a simple calculator using switch-case.",
          "Count how many times a coin lands on heads/tails (use random).",
          "Print frequency of each digit in a number.",
          "Find common elements between two arrays.",
          "Print characters that are common in two strings.",
          "Count how many prime numbers are there in an array.",
          "Print all palindromic words from a sentence.",
        ],
      },
    ],
  },
];

// Tag helper based on the phase name.
function tagsForTopic(topic) {
  const base = ["logic-building", "practice"];
  if (/Conditional/.test(topic)) return [...base, "conditionals"];
  if (/Looping/.test(topic)) return [...base, "loops", "patterns"];
  if (/Recursion/.test(topic)) return [...base, "recursion"];
  if (/Arrays/.test(topic)) return [...base, "array"];
  if (/Strings/.test(topic)) return [...base, "string"];
  return [...base, "mixed"];
}

async function main() {
  // Ensure the category exists.
  let category = await db.categories.findUnique({ slug: CATEGORY_SLUG });
  if (!category) {
    category = await db.categories.create({
      name: CATEGORY_NAME,
      slug: CATEGORY_SLUG,
      description: CATEGORY_DESC,
      sectionId: SECTION_ID,
      domainId: DOMAIN_ID,
    });
    console.log(`Created category: ${CATEGORY_NAME} (${category.id})`);
  } else {
    console.log(`Category exists: ${CATEGORY_NAME} (${category.id})`);
  }

  const topicCache = new Map();
  async function getTopic(topicName) {
    if (topicCache.has(topicName)) return topicCache.get(topicName);
    const slug = `lb-${slugify(topicName)}`;
    let topic = await db.topics.findUnique({ slug });
    if (!topic) {
      topic = await db.topics.create({
        categoryId: category.id,
        name: topicName,
        slug,
      });
      console.log(`  + topic: ${topicName} (${slug})`);
    }
    topicCache.set(topicName, topic);
    return topic;
  }

  let created = 0;
  let skipped = 0;
  let total = 0;

  for (let p = 0; p < PHASES.length; p++) {
    const phase = PHASES[p];
    const topic = await getTopic(phase.topic);
    const tags = tagsForTopic(phase.topic);
    // Phase key keeps slugs globally unique even when the same statement text
    // appears in more than one phase (e.g. "Armstrong number" in P2 and P6).
    const phaseKey = `p${p + 1}`;
    for (const group of phase.groups) {
      for (const statement of group.items) {
        total++;
        const slug = `lb-${phaseKey}-${slugify(statement)}`;
        if (!slug || slug === `lb-${phaseKey}-`) {
          skipped++;
          continue;
        }
        const existing = await db.questions.findUnique({ slug });
        if (existing) {
          skipped++;
          continue;
        }
        const { body, answer } = makeMd(statement);
        await db.questions.create({
          topicId: topic.id,
          title: statement.replace(/\s+/g, " ").trim(),
          slug,
          bodyMd: body,
          answerMd: answer,
          difficulty: group.difficulty,
          tags,
          isPremium: false,
          status: "Published",
        });
        created++;
      }
    }
  }

  console.log(
    `\nImport complete: ${created} created, ${skipped} skipped, ${total} total problems, ${topicCache.size} topics.`
  );
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
