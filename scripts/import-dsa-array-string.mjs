// -----------------------------------------------------------------------------
// Import "Top 50 Array & String Interview Questions" (by Abhishek Rathor) into
// the DSA category of HikeReady.
//
// The source PDF only had terse pseudocode, so every question here is REWRITTEN
// with a proper beginner-friendly explanation:
//   bodyMd   -> the problem statement + a tiny example
//   answerMd -> Approach (plain English) + clean JavaScript code + Complexity
//
// Questions are split into two topics under DSA:
//   "Arrays"  (reuses the existing DSA Arrays topic)
//   "Strings" (created if missing)
//
// Idempotent: skips any question whose slug already exists; never wipes data.
// Slugs are prefixed "dsa-as-" to stay globally unique.
//
// Usage:  node scripts/import-dsa-array-string.mjs
// -----------------------------------------------------------------------------

// Use the JSON layer directly. Content collections (categories/topics/questions)
// are JSON-backed, and this avoids pulling in Next.js server-only modules
// (next/headers via dataSourceMode) that can't load in a plain Node script.
import { jsonDb as db } from "../lib/jsonDb.js";

const CATEGORY_SLUG = "dsa";

// Helper to keep the data below compact and readable.
// b = bodyMd (problem), a = answerMd (explanation + code + complexity).
const md = (approach, code, time, space) =>
  `## Approach\n${approach}\n\n## Code (JavaScript)\n\`\`\`js\n${code}\n\`\`\`\n\n## Complexity\n- **Time:** ${time}\n- **Space:** ${space}`;

// -----------------------------------------------------------------------------
// The 50 questions. topic: "Arrays" | "Strings".
// -----------------------------------------------------------------------------
const QUESTIONS = [
  // ---------------------------- ARRAYS -------------------------------------
  {
    topic: "Arrays",
    title: "Find Maximum Element in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Given an array of numbers, return the largest element.\n\n**Example:** `[3, 7, 2, 9, 4]` -> `9`",
    answerMd: md(
      "Assume the first element is the maximum. Walk through the rest of the array; whenever you find a value bigger than your current max, update max. After one pass you have the answer.",
      `function findMax(a) {\n  let max = a[0];\n  for (let i = 1; i < a.length; i++) {\n    if (a[i] > max) max = a[i];\n  }\n  return max;\n}\n\nconsole.log(findMax([3, 7, 2, 9, 4])); // 9`,
      "O(n) — one pass over the array",
      "O(1) — only a single variable"
    ),
  },
  {
    topic: "Arrays",
    title: "Find Minimum Element in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Given an array of numbers, return the smallest element.\n\n**Example:** `[3, 7, 2, 9, 4]` -> `2`",
    answerMd: md(
      "Mirror image of finding the maximum. Assume the first element is the minimum, then update it whenever you see a smaller value during a single pass.",
      `function findMin(a) {\n  let min = a[0];\n  for (let i = 1; i < a.length; i++) {\n    if (a[i] < min) min = a[i];\n  }\n  return min;\n}\n\nconsole.log(findMin([3, 7, 2, 9, 4])); // 2`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Sum of Array Elements",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Return the sum of all elements in an array.\n\n**Example:** `[1, 2, 3, 4]` -> `10`",
    answerMd: md(
      "Start a running total at 0 and add every element to it as you loop through the array.",
      `function sum(a) {\n  let total = 0;\n  for (let i = 0; i < a.length; i++) {\n    total += a[i];\n  }\n  return total;\n}\n\nconsole.log(sum([1, 2, 3, 4])); // 10`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Reverse an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "two-pointers"],
    bodyMd:
      "Reverse the elements of an array in place.\n\n**Example:** `[1, 2, 3, 4]` -> `[4, 3, 2, 1]`",
    answerMd: md(
      "Use two pointers: one at the start (i) and one at the end (j). Swap the two elements, then move i forward and j backward. Stop when they meet in the middle.",
      `function reverse(a) {\n  let i = 0, j = a.length - 1;\n  while (i < j) {\n    [a[i], a[j]] = [a[j], a[i]]; // swap\n    i++;\n    j--;\n  }\n  return a;\n}\n\nconsole.log(reverse([1, 2, 3, 4])); // [4, 3, 2, 1]`,
      "O(n)",
      "O(1) — reversed in place"
    ),
  },
  {
    topic: "Arrays",
    title: "Check if an Array is Sorted",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Check whether an array is sorted in non-decreasing (ascending) order.\n\n**Example:** `[1, 2, 2, 5]` -> `true`, `[1, 3, 2]` -> `false`",
    answerMd: md(
      "Compare each element with the one right after it. If you ever find an element larger than its neighbor, the array is not sorted. If you finish the loop without that happening, it is sorted.",
      `function isSorted(a) {\n  for (let i = 0; i < a.length - 1; i++) {\n    if (a[i] > a[i + 1]) return false;\n  }\n  return true;\n}\n\nconsole.log(isSorted([1, 2, 2, 5])); // true\nconsole.log(isSorted([1, 3, 2]));    // false`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Linear Search in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "searching"],
    bodyMd:
      "Find the index of a target value in an array. Return `-1` if it is not present.\n\n**Example:** search `9` in `[3, 7, 9, 2]` -> `2`",
    answerMd: md(
      "Check each element one by one from left to right. The moment you find the target, return its index. If the loop ends, the value was not found.",
      `function linearSearch(a, key) {\n  for (let i = 0; i < a.length; i++) {\n    if (a[i] === key) return i;\n  }\n  return -1;\n}\n\nconsole.log(linearSearch([3, 7, 9, 2], 9)); // 2`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Binary Search",
    difficulty: "Medium",
    tags: ["array", "dsa", "searching", "divide-and-conquer"],
    bodyMd:
      "Find a target in a **sorted** array. Return its index or `-1`.\n\n**Example:** search `7` in `[1, 3, 5, 7, 9]` -> `3`",
    answerMd: md(
      "Because the array is sorted, look at the middle element. If it equals the target you are done. If the target is smaller, it must be in the left half, so throw away the right half; otherwise throw away the left half. Repeat until the range is empty. Each step halves the search space.",
      `function binarySearch(a, key) {\n  let low = 0, high = a.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (a[mid] === key) return mid;\n    if (a[mid] < key) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n\nconsole.log(binarySearch([1, 3, 5, 7, 9], 7)); // 3`,
      "O(log n) — search space halves each step",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find the Second Largest Element",
    difficulty: "Medium",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Return the second largest distinct value in an array.\n\n**Example:** `[10, 5, 8, 10, 3]` -> `8`",
    answerMd: md(
      "Track two variables: the largest and the second largest. For each element, if it beats the largest, the old largest becomes the second largest and the new value becomes the largest. If it only beats the second largest (and is not equal to the largest), update the second largest. This finds the answer in one pass.",
      `function secondLargest(a) {\n  let largest = -Infinity, second = -Infinity;\n  for (const x of a) {\n    if (x > largest) {\n      second = largest;\n      largest = x;\n    } else if (x > second && x < largest) {\n      second = x;\n    }\n  }\n  return second;\n}\n\nconsole.log(secondLargest([10, 5, 8, 10, 3])); // 8`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Count Even Numbers in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Count how many elements are even.\n\n**Example:** `[1, 2, 3, 4, 6]` -> `3`",
    answerMd: md(
      "A number is even when the remainder of dividing by 2 is 0 (`x % 2 === 0`). Loop through the array and increment a counter each time that is true.",
      `function countEven(a) {\n  let count = 0;\n  for (const x of a) {\n    if (x % 2 === 0) count++;\n  }\n  return count;\n}\n\nconsole.log(countEven([1, 2, 3, 4, 6])); // 3`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Count Odd Numbers in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "traversal"],
    bodyMd:
      "Count how many elements are odd.\n\n**Example:** `[1, 2, 3, 4, 6]` -> `2`",
    answerMd: md(
      "A number is odd when `x % 2 !== 0`. Loop through the array and count how many times that is true.",
      `function countOdd(a) {\n  let count = 0;\n  for (const x of a) {\n    if (x % 2 !== 0) count++;\n  }\n  return count;\n}\n\nconsole.log(countOdd([1, 2, 3, 4, 6])); // 2`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find Duplicate Elements in an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return the values that appear more than once.\n\n**Example:** `[1, 2, 2, 3, 3, 3]` -> `[2, 3]`",
    answerMd: md(
      "The brute-force way compares every pair (O(n^2)). A faster way uses a Set: as you scan, remember which values you have already seen. If you meet a value that is already in the 'seen' set, it is a duplicate.",
      `function findDuplicates(a) {\n  const seen = new Set();\n  const dups = new Set();\n  for (const x of a) {\n    if (seen.has(x)) dups.add(x);\n    else seen.add(x);\n  }\n  return [...dups];\n}\n\nconsole.log(findDuplicates([1, 2, 2, 3, 3, 3])); // [2, 3]`,
      "O(n)",
      "O(n) — for the sets"
    ),
  },
  {
    topic: "Arrays",
    title: "Remove Duplicates from an Array",
    difficulty: "Easy",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return a new array with duplicates removed, keeping the first occurrence.\n\n**Example:** `[1, 2, 2, 3, 1]` -> `[1, 2, 3]`",
    answerMd: md(
      "Keep a Set of values you have already added. Walk the array and only push a value into the result if it is not in the Set yet. (In real JS you can also just do `[...new Set(a)]`.)",
      `function removeDuplicates(a) {\n  const seen = new Set();\n  const result = [];\n  for (const x of a) {\n    if (!seen.has(x)) {\n      seen.add(x);\n      result.push(x);\n    }\n  }\n  return result;\n}\n\nconsole.log(removeDuplicates([1, 2, 2, 3, 1])); // [1, 2, 3]`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find the Missing Number",
    difficulty: "Medium",
    tags: ["array", "dsa", "math"],
    bodyMd:
      "An array holds numbers from `1` to `n` with exactly one missing. Find it.\n\n**Example:** `n = 5`, `[1, 2, 4, 5]` -> `3`",
    answerMd: md(
      "The sum of `1..n` is `n*(n+1)/2`. Add up the numbers actually present, then subtract that from the expected sum. The difference is the missing number. No extra data structure needed.",
      `function missingNumber(a, n) {\n  const expected = (n * (n + 1)) / 2;\n  let actual = 0;\n  for (const x of a) actual += x;\n  return expected - actual;\n}\n\nconsole.log(missingNumber([1, 2, 4, 5], 5)); // 3`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Rotate an Array by One Position",
    difficulty: "Easy",
    tags: ["array", "dsa", "rotation"],
    bodyMd:
      "Rotate the array to the right by one step (the last element moves to the front).\n\n**Example:** `[1, 2, 3, 4]` -> `[4, 1, 2, 3]`",
    answerMd: md(
      "Save the last element in a temp variable. Shift every element one place to the right (start from the end so you do not overwrite values you still need). Finally, put the saved element at index 0.",
      `function rotateByOne(a) {\n  const last = a[a.length - 1];\n  for (let i = a.length - 1; i > 0; i--) {\n    a[i] = a[i - 1];\n  }\n  a[0] = last;\n  return a;\n}\n\nconsole.log(rotateByOne([1, 2, 3, 4])); // [4, 1, 2, 3]`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Merge Two Arrays",
    difficulty: "Easy",
    tags: ["array", "dsa"],
    bodyMd:
      "Combine two arrays into one.\n\n**Example:** `[1, 2]` + `[3, 4]` -> `[1, 2, 3, 4]`",
    answerMd: md(
      "Create a result array. Copy every element of the first array, then every element of the second array. (In JS you can also use the spread operator `[...a, ...b]`.)",
      `function merge(a, b) {\n  const c = [];\n  for (const x of a) c.push(x);\n  for (const y of b) c.push(y);\n  return c;\n}\n\nconsole.log(merge([1, 2], [3, 4])); // [1, 2, 3, 4]`,
      "O(n + m)",
      "O(n + m) — for the merged array"
    ),
  },
  {
    topic: "Arrays",
    title: "Two Sum Problem",
    difficulty: "Medium",
    tags: ["array", "dsa", "hashing", "two-pointers"],
    bodyMd:
      "Return the indices of two numbers that add up to a target.\n\n**Example:** `[2, 7, 11, 15]`, target `9` -> `[0, 1]` (because `2 + 7 = 9`)",
    answerMd: md(
      "The naive way checks every pair (O(n^2)). The efficient way uses a hash map: for each number, compute what its 'complement' would need to be (`target - current`). If that complement was already seen, you found the pair. Otherwise store the current number and its index for later lookups.",
      `function twoSum(a, target) {\n  const seen = new Map(); // value -> index\n  for (let i = 0; i < a.length; i++) {\n    const need = target - a[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(a[i], i);\n  }\n  return [];\n}\n\nconsole.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]`,
      "O(n)",
      "O(n) — for the hash map"
    ),
  },

  // ---------------------------- STRINGS ------------------------------------
  {
    topic: "Strings",
    title: "Reverse a String",
    difficulty: "Easy",
    tags: ["string", "dsa", "two-pointers"],
    bodyMd:
      'Reverse the characters of a string.\n\n**Example:** `"hello"` -> `"olleh"`',
    answerMd: md(
      "Convert the string to a character array (strings are immutable in JS). Use two pointers from both ends, swapping characters until they meet, then join back into a string.",
      `function reverseString(s) {\n  const arr = s.split("");\n  let i = 0, j = arr.length - 1;\n  while (i < j) {\n    [arr[i], arr[j]] = [arr[j], arr[i]];\n    i++;\n    j--;\n  }\n  return arr.join("");\n}\n\nconsole.log(reverseString("hello")); // "olleh"`,
      "O(n)",
      "O(n) — for the character array"
    ),
  },
  {
    topic: "Strings",
    title: "Check if a String is a Palindrome",
    difficulty: "Easy",
    tags: ["string", "dsa", "two-pointers"],
    bodyMd:
      'A palindrome reads the same forwards and backwards. Check if a string is one.\n\n**Example:** `"madam"` -> `true`, `"hello"` -> `false`',
    answerMd: md(
      "Compare the first and last characters, then move inward. If any pair does not match, it is not a palindrome. If the pointers cross without a mismatch, it is a palindrome.",
      `function isPalindrome(s) {\n  let i = 0, j = s.length - 1;\n  while (i < j) {\n    if (s[i] !== s[j]) return false;\n    i++;\n    j--;\n  }\n  return true;\n}\n\nconsole.log(isPalindrome("madam")); // true`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Characters in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count the total number of characters in a string (its length).\n\n**Example:** `"hello"` -> `5`',
    answerMd: md(
      "Walk through the string incrementing a counter. (In JS you would normally just use `s.length`, but the manual version shows the idea.)",
      `function countChars(s) {\n  let count = 0;\n  for (const _ of s) count++;\n  return count;\n}\n\nconsole.log(countChars("hello")); // 5`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Vowels in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count the vowels (a, e, i, o, u) in a string.\n\n**Example:** `"education"` -> `5`',
    answerMd: md(
      "Keep a set/string of vowels. Lowercase each character and check if it is a vowel; if so, increment the counter.",
      `function countVowels(s) {\n  const vowels = "aeiou";\n  let count = 0;\n  for (const ch of s.toLowerCase()) {\n    if (vowels.includes(ch)) count++;\n  }\n  return count;\n}\n\nconsole.log(countVowels("education")); // 5`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Consonants in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count the consonants (letters that are not vowels) in a string.\n\n**Example:** `"hello"` -> `3`',
    answerMd: md(
      "A consonant is an alphabet letter that is not a vowel. Check each character: it must be a letter (a-z) and not one of a, e, i, o, u.",
      `function countConsonants(s) {\n  const vowels = "aeiou";\n  let count = 0;\n  for (const ch of s.toLowerCase()) {\n    if (ch >= "a" && ch <= "z" && !vowels.includes(ch)) count++;\n  }\n  return count;\n}\n\nconsole.log(countConsonants("hello")); // 3`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Words in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count the number of words in a sentence.\n\n**Example:** `"I love coding"` -> `3`',
    answerMd: md(
      "Trim the string and split it on runs of whitespace. The number of pieces is the word count. Handle the empty-string case so it returns 0.",
      `function countWords(s) {\n  const trimmed = s.trim();\n  if (trimmed === "") return 0;\n  return trimmed.split(/\\s+/).length;\n}\n\nconsole.log(countWords("I love coding")); // 3`,
      "O(n)",
      "O(n) — for the split pieces"
    ),
  },
  {
    topic: "Strings",
    title: "Convert a String to Uppercase",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Convert all letters in a string to uppercase.\n\n**Example:** `"hello"` -> `"HELLO"`',
    answerMd: md(
      "The built-in way is `s.toUpperCase()`. Manually, for each lowercase letter (a-z) you subtract 32 from its character code to get the uppercase version (based on the ASCII table).",
      `function toUpper(s) {\n  let result = "";\n  for (const ch of s) {\n    if (ch >= "a" && ch <= "z") {\n      result += String.fromCharCode(ch.charCodeAt(0) - 32);\n    } else {\n      result += ch;\n    }\n  }\n  return result;\n}\n\nconsole.log(toUpper("hello")); // "HELLO"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Convert a String to Lowercase",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Convert all letters in a string to lowercase.\n\n**Example:** `"HELLO"` -> `"hello"`',
    answerMd: md(
      "The built-in way is `s.toLowerCase()`. Manually, for each uppercase letter (A-Z) you add 32 to its character code to get the lowercase version.",
      `function toLower(s) {\n  let result = "";\n  for (const ch of s) {\n    if (ch >= "A" && ch <= "Z") {\n      result += String.fromCharCode(ch.charCodeAt(0) + 32);\n    } else {\n      result += ch;\n    }\n  }\n  return result;\n}\n\nconsole.log(toLower("HELLO")); // "hello"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Check if Two Strings are Anagrams",
    difficulty: "Medium",
    tags: ["string", "dsa", "sorting", "hashing"],
    bodyMd:
      'Two strings are anagrams if they contain the same letters in any order.\n\n**Example:** `"listen"` and `"silent"` -> `true`',
    answerMd: md(
      "Simplest approach: sort both strings and compare — anagrams become identical when sorted. Faster approach: count how often each character appears in the first string, then subtract using the second; if all counts end at zero, they are anagrams.",
      `function isAnagram(s1, s2) {\n  if (s1.length !== s2.length) return false;\n  const sort = (str) => str.split("").sort().join("");\n  return sort(s1) === sort(s2);\n}\n\nconsole.log(isAnagram("listen", "silent")); // true`,
      "O(n log n) — due to sorting (O(n) with counting)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Remove Spaces from a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Remove all spaces from a string.\n\n**Example:** `"h e l l o"` -> `"hello"`',
    answerMd: md(
      "Build a new string by appending only the characters that are not spaces. (In JS you can also use `s.replace(/ /g, \"\")`.)",
      `function removeSpaces(s) {\n  let result = "";\n  for (const ch of s) {\n    if (ch !== " ") result += ch;\n  }\n  return result;\n}\n\nconsole.log(removeSpaces("h e l l o")); // "hello"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Find the Length of a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Return the number of characters in a string without using the built-in length.\n\n**Example:** `"code"` -> `4`',
    answerMd: md(
      "Iterate over the string and count each character. (Normally you would just use `s.length`.)",
      `function lengthOf(s) {\n  let count = 0;\n  for (const _ of s) count++;\n  return count;\n}\n\nconsole.log(lengthOf("code")); // 4`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Find the Frequency of Characters",
    difficulty: "Easy",
    tags: ["string", "dsa", "hashing"],
    bodyMd:
      'Count how many times each character appears.\n\n**Example:** `"apple"` -> `{ a: 1, p: 2, l: 1, e: 1 }`',
    answerMd: md(
      "Use a map/object keyed by the character. For each character, increment its stored count (starting from 0 if it has not been seen).",
      `function charFrequency(s) {\n  const freq = {};\n  for (const ch of s) {\n    freq[ch] = (freq[ch] || 0) + 1;\n  }\n  return freq;\n}\n\nconsole.log(charFrequency("apple")); // { a: 1, p: 2, l: 1, e: 1 }`,
      "O(n)",
      "O(k) — k = number of distinct characters"
    ),
  },
  {
    topic: "Strings",
    title: "Replace a Character in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Replace every occurrence of one character with another.\n\n**Example:** replace `"o"` with `"0"` in `"food"` -> `"f00d"`',
    answerMd: md(
      "Build a new string: for each character, if it matches the old one, append the new character instead; otherwise keep it. (In JS: `s.replaceAll(old, next)`.)",
      `function replaceChar(s, oldCh, newCh) {\n  let result = "";\n  for (const ch of s) {\n    result += ch === oldCh ? newCh : ch;\n  }\n  return result;\n}\n\nconsole.log(replaceChar("food", "o", "0")); // "f00d"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Compare Two Strings",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Check whether two strings are exactly equal.\n\n**Example:** `"abc"` vs `"abc"` -> `true`',
    answerMd: md(
      "First compare lengths; if they differ, the strings cannot be equal. Otherwise compare character by character. In JS you can simply use `===`, but the manual version shows what that comparison does under the hood.",
      `function areEqual(s1, s2) {\n  if (s1.length !== s2.length) return false;\n  for (let i = 0; i < s1.length; i++) {\n    if (s1[i] !== s2[i]) return false;\n  }\n  return true;\n}\n\nconsole.log(areEqual("abc", "abc")); // true`,
      "O(n)",
      "O(1)"
    ),
  },

  // ------------------------- MIXED (31-50) ---------------------------------
  {
    topic: "Arrays",
    title: "Bubble Sort",
    difficulty: "Medium",
    tags: ["array", "dsa", "sorting"],
    bodyMd:
      "Sort an array in ascending order using bubble sort.\n\n**Example:** `[5, 1, 4, 2]` -> `[1, 2, 4, 5]`",
    answerMd: md(
      "Repeatedly walk through the array comparing adjacent pairs. If a pair is out of order, swap them. After each full pass the largest remaining value 'bubbles' to the end. Repeat until no swaps are needed.",
      `function bubbleSort(a) {\n  for (let i = 0; i < a.length - 1; i++) {\n    let swapped = false;\n    for (let j = 0; j < a.length - i - 1; j++) {\n      if (a[j] > a[j + 1]) {\n        [a[j], a[j + 1]] = [a[j + 1], a[j]];\n        swapped = true;\n      }\n    }\n    if (!swapped) break; // already sorted\n  }\n  return a;\n}\n\nconsole.log(bubbleSort([5, 1, 4, 2])); // [1, 2, 4, 5]`,
      "O(n^2) worst case, O(n) best case (already sorted)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Left Rotate an Array by One",
    difficulty: "Easy",
    tags: ["array", "dsa", "rotation"],
    bodyMd:
      "Rotate the array to the left by one step (the first element moves to the end).\n\n**Example:** `[1, 2, 3, 4]` -> `[2, 3, 4, 1]`",
    answerMd: md(
      "Save the first element. Shift every element one place to the left. Put the saved element at the last position.",
      `function leftRotate(a) {\n  const first = a[0];\n  for (let i = 0; i < a.length - 1; i++) {\n    a[i] = a[i + 1];\n  }\n  a[a.length - 1] = first;\n  return a;\n}\n\nconsole.log(leftRotate([1, 2, 3, 4])); // [2, 3, 4, 1]`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Right Rotate an Array by One",
    difficulty: "Easy",
    tags: ["array", "dsa", "rotation"],
    bodyMd:
      "Rotate the array to the right by one step.\n\n**Example:** `[1, 2, 3, 4]` -> `[4, 1, 2, 3]`",
    answerMd: md(
      "Save the last element, shift everything one place to the right, then put the saved element at index 0.",
      `function rightRotate(a) {\n  const last = a[a.length - 1];\n  for (let i = a.length - 1; i > 0; i--) {\n    a[i] = a[i - 1];\n  }\n  a[0] = last;\n  return a;\n}\n\nconsole.log(rightRotate([1, 2, 3, 4])); // [4, 1, 2, 3]`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find Common Elements in Two Arrays",
    difficulty: "Easy",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return the values that appear in both arrays.\n\n**Example:** `[1, 2, 3]` and `[2, 3, 4]` -> `[2, 3]`",
    answerMd: md(
      "Put the first array into a Set for O(1) lookups. Then scan the second array and keep every value that the Set contains. Using a Set avoids the slow O(n*m) nested loop.",
      `function commonElements(a, b) {\n  const setA = new Set(a);\n  const result = new Set();\n  for (const x of b) {\n    if (setA.has(x)) result.add(x);\n  }\n  return [...result];\n}\n\nconsole.log(commonElements([1, 2, 3], [2, 3, 4])); // [2, 3]`,
      "O(n + m)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Remove a Character from a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Remove all occurrences of a given character.\n\n**Example:** remove `"l"` from `"hello"` -> `"heo"`',
    answerMd: md(
      "Build a new string that skips the target character. (In JS: `s.replaceAll(target, \"\")`.)",
      `function removeChar(s, target) {\n  let result = "";\n  for (const ch of s) {\n    if (ch !== target) result += ch;\n  }\n  return result;\n}\n\nconsole.log(removeChar("hello", "l")); // "heo"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Check for a Substring",
    difficulty: "Easy",
    tags: ["string", "dsa", "searching"],
    bodyMd:
      'Check whether one string appears inside another.\n\n**Example:** does `"world"` appear in `"hello world"`? -> `true`',
    answerMd: md(
      "The built-in way is `str.includes(sub)`. Conceptually you slide the substring across the main string, checking at each position whether the characters match.",
      `function hasSubstring(str, sub) {\n  return str.includes(sub);\n}\n\nconsole.log(hasSubstring("hello world", "world")); // true`,
      "O(n * m) naive, O(n + m) with KMP",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Reverse the Words in a String",
    difficulty: "Medium",
    tags: ["string", "dsa"],
    bodyMd:
      'Reverse the order of words (not the letters).\n\n**Example:** `"I love coding"` -> `"coding love I"`',
    answerMd: md(
      "Split the sentence into words on whitespace, reverse the array of words, then join them back with a single space. Trim first to avoid empty pieces.",
      `function reverseWords(s) {\n  return s.trim().split(/\\s+/).reverse().join(" ");\n}\n\nconsole.log(reverseWords("I love coding")); // "coding love I"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Find the Largest Word in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Return the longest word in a sentence.\n\n**Example:** `"I love programming"` -> `"programming"`',
    answerMd: md(
      "Split into words, then track the word with the greatest length as you loop through them.",
      `function largestWord(s) {\n  const words = s.trim().split(/\\s+/);\n  let longest = "";\n  for (const w of words) {\n    if (w.length > longest.length) longest = w;\n  }\n  return longest;\n}\n\nconsole.log(largestWord("I love programming")); // "programming"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Digits in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count how many numeric digits (0-9) are in a string.\n\n**Example:** `"a1b2c3"` -> `3`',
    answerMd: md(
      "Check each character: if it falls between '0' and '9', it is a digit. Increment a counter for each one.",
      `function countDigits(s) {\n  let count = 0;\n  for (const ch of s) {\n    if (ch >= "0" && ch <= "9") count++;\n  }\n  return count;\n}\n\nconsole.log(countDigits("a1b2c3")); // 3`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Count Special Characters in a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Count characters that are not letters or digits (e.g. `@`, `#`, `!`).\n\n**Example:** `"a@b#1"` -> `2`',
    answerMd: md(
      "A special character is anything that is not a letter and not a digit. Test each character and count the ones that fail both checks. Spaces can be counted as special or skipped depending on the definition.",
      `function countSpecial(s) {\n  let count = 0;\n  for (const ch of s) {\n    const isLetter = (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z");\n    const isDigit = ch >= "0" && ch <= "9";\n    if (!isLetter && !isDigit && ch !== " ") count++;\n  }\n  return count;\n}\n\nconsole.log(countSpecial("a@b#1")); // 2`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Check if an Array is a Palindrome",
    difficulty: "Easy",
    tags: ["array", "dsa", "two-pointers"],
    bodyMd:
      "Check whether an array reads the same forwards and backwards.\n\n**Example:** `[1, 2, 3, 2, 1]` -> `true`",
    answerMd: md(
      "Same two-pointer idea as a string palindrome. Compare the outermost pair and move inward; a single mismatch means it is not a palindrome.",
      `function isArrayPalindrome(a) {\n  let i = 0, j = a.length - 1;\n  while (i < j) {\n    if (a[i] !== a[j]) return false;\n    i++;\n    j--;\n  }\n  return true;\n}\n\nconsole.log(isArrayPalindrome([1, 2, 3, 2, 1])); // true`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find the First Repeating Element",
    difficulty: "Medium",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return the first element that appears more than once (earliest first occurrence).\n\n**Example:** `[3, 2, 1, 2, 3]` -> `3`",
    answerMd: md(
      "Scan from right to left, remembering seen values in a Set, and keep updating the answer to the current index whenever the value was already seen. This finds the element whose first occurrence comes earliest. (Alternatively count frequencies, then scan left to right for the first with count > 1.)",
      `function firstRepeating(a) {\n  const seen = new Set();\n  let result = -1;\n  for (let i = a.length - 1; i >= 0; i--) {\n    if (seen.has(a[i])) result = a[i];\n    else seen.add(a[i]);\n  }\n  return result;\n}\n\nconsole.log(firstRepeating([3, 2, 1, 2, 3])); // 3`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Find the First Non-Repeating Character",
    difficulty: "Medium",
    tags: ["string", "dsa", "hashing"],
    bodyMd:
      'Return the first character that appears exactly once.\n\n**Example:** `"aabbcdd"` -> `"c"`',
    answerMd: md(
      "First pass: count how many times each character appears. Second pass: walk the string again and return the first character whose count is 1. Two passes keep it O(n).",
      `function firstNonRepeating(s) {\n  const freq = {};\n  for (const ch of s) freq[ch] = (freq[ch] || 0) + 1;\n  for (const ch of s) {\n    if (freq[ch] === 1) return ch;\n  }\n  return null;\n}\n\nconsole.log(firstNonRepeating("aabbcdd")); // "c"`,
      "O(n)",
      "O(k) — k distinct characters"
    ),
  },
  {
    topic: "Strings",
    title: "Sort the Characters of a String",
    difficulty: "Easy",
    tags: ["string", "dsa", "sorting"],
    bodyMd:
      'Sort a string\'s characters alphabetically.\n\n**Example:** `"dcba"` -> `"abcd"`',
    answerMd: md(
      "Strings are immutable, so split into a character array, sort the array, and join it back into a string.",
      `function sortString(s) {\n  return s.split("").sort().join("");\n}\n\nconsole.log(sortString("dcba")); // "abcd"`,
      "O(n log n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Remove Vowels from a String",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Remove all vowels from a string.\n\n**Example:** `"education"` -> `"dctn"`',
    answerMd: md(
      "Build a new string with only the characters that are not vowels. Lowercase the check so it catches both cases.",
      `function removeVowels(s) {\n  const vowels = "aeiou";\n  let result = "";\n  for (const ch of s) {\n    if (!vowels.includes(ch.toLowerCase())) result += ch;\n  }\n  return result;\n}\n\nconsole.log(removeVowels("education")); // "dctn"`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find the Intersection of Two Arrays",
    difficulty: "Easy",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return the distinct values that appear in both arrays.\n\n**Example:** `[1, 2, 2, 3]` and `[2, 3, 4]` -> `[2, 3]`",
    answerMd: md(
      "Put one array into a Set. Scan the other array; keep values that are in the Set. Use a result Set so duplicates are not repeated.",
      `function intersection(a, b) {\n  const setA = new Set(a);\n  const result = new Set();\n  for (const x of b) {\n    if (setA.has(x)) result.add(x);\n  }\n  return [...result];\n}\n\nconsole.log(intersection([1, 2, 2, 3], [2, 3, 4])); // [2, 3]`,
      "O(n + m)",
      "O(n)"
    ),
  },
  {
    topic: "Arrays",
    title: "Find the Union of Two Arrays",
    difficulty: "Easy",
    tags: ["array", "dsa", "hashing"],
    bodyMd:
      "Return all distinct values from both arrays combined.\n\n**Example:** `[1, 2, 3]` and `[2, 3, 4]` -> `[1, 2, 3, 4]`",
    answerMd: md(
      "Add every element of both arrays to one Set (which automatically drops duplicates), then convert the Set back to an array.",
      `function union(a, b) {\n  return [...new Set([...a, ...b])];\n}\n\nconsole.log(union([1, 2, 3], [2, 3, 4])); // [1, 2, 3, 4]`,
      "O(n + m)",
      "O(n + m)"
    ),
  },
  {
    topic: "Arrays",
    title: "Maximum Subarray Sum (Kadane's Algorithm)",
    difficulty: "Medium",
    tags: ["array", "dsa", "dynamic-programming"],
    bodyMd:
      "Find the largest sum of any contiguous subarray.\n\n**Example:** `[-2, 1, -3, 4, -1, 2, 1, -5, 4]` -> `6` (from `[4, -1, 2, 1]`)",
    answerMd: md(
      "Kadane's algorithm: keep a running sum. At each element decide whether to extend the current subarray or start fresh from this element (`current = max(x, current + x)`). Track the best sum seen so far. Starting the max from the first element handles all-negative arrays correctly.",
      `function maxSubarraySum(a) {\n  let current = a[0];\n  let best = a[0];\n  for (let i = 1; i < a.length; i++) {\n    current = Math.max(a[i], current + a[i]);\n    best = Math.max(best, current);\n  }\n  return best;\n}\n\nconsole.log(maxSubarraySum([-2, 1, -3, 4, -1, 2, 1, -5, 4])); // 6`,
      "O(n)",
      "O(1)"
    ),
  },
  {
    topic: "Strings",
    title: "Split a String by Spaces",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Split a sentence into an array of words.\n\n**Example:** `"I love coding"` -> `["I", "love", "coding"]`',
    answerMd: md(
      "Trim the string, then split on one-or-more whitespace characters so extra spaces do not create empty entries.",
      `function splitBySpace(s) {\n  const trimmed = s.trim();\n  if (trimmed === "") return [];\n  return trimmed.split(/\\s+/);\n}\n\nconsole.log(splitBySpace("I love coding")); // ["I", "love", "coding"]`,
      "O(n)",
      "O(n)"
    ),
  },
  {
    topic: "Strings",
    title: "Concatenate Two Strings",
    difficulty: "Easy",
    tags: ["string", "dsa"],
    bodyMd:
      'Join two strings into one.\n\n**Example:** `"Hello, "` + `"World"` -> `"Hello, World"`',
    answerMd: md(
      "Use the `+` operator (or template literals / `concat`) to append the second string to the first.",
      `function concat(s1, s2) {\n  return s1 + s2;\n}\n\nconsole.log(concat("Hello, ", "World")); // "Hello, World"`,
      "O(n + m)",
      "O(n + m)"
    ),
  },
];

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[`*_>#|'"()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);

async function main() {
  console.log(`Preparing to import ${QUESTIONS.length} DSA questions...`);

  const category = await db.categories.findUnique({ slug: CATEGORY_SLUG });
  if (!category) {
    throw new Error(`DSA category (slug="${CATEGORY_SLUG}") not found.`);
  }
  console.log(`Category: ${category.name} (${category.id})`);

  // Ensure the two topics exist.
  const topicCache = new Map();
  async function getTopic(topicName) {
    if (topicCache.has(topicName)) return topicCache.get(topicName);
    const slug = `dsa-${slugify(topicName)}`;
    let topic = await db.topics.findUnique({ slug });
    if (!topic) {
      topic = await db.topics.create({
        categoryId: category.id,
        name: topicName,
        slug,
      });
      console.log(`  + created topic: ${topicName} (${slug})`);
    } else {
      console.log(`  = topic exists: ${topicName} (${slug})`);
    }
    topicCache.set(topicName, topic);
    return topic;
  }

  let created = 0;
  let skipped = 0;

  for (const q of QUESTIONS) {
    const slug = `dsa-as-${slugify(q.title)}`;
    const existing = await db.questions.findUnique({ slug });
    if (existing) {
      skipped++;
      continue;
    }
    const topic = await getTopic(q.topic);
    await db.questions.create({
      topicId: topic.id,
      title: q.title,
      slug,
      bodyMd: q.bodyMd,
      answerMd: q.answerMd,
      difficulty: q.difficulty,
      tags: q.tags,
      isPremium: false,
      status: "Published",
    });
    created++;
  }

  console.log(
    `\nImport complete: ${created} created, ${skipped} skipped (already existed).`
  );
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
