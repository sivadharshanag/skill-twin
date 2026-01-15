// Sample Quiz Data for Testing
export const sampleQuizzes = [
  {
    courseId: null, // Will be set when seeding
    courseSlug: 'advanced-react',
    moduleWeek: 1,
    title: 'React Custom Hooks Fundamentals',
    description: 'Test your understanding of custom hooks and composition patterns',
    passingScore: 70,
    timeLimit: 15,
    questions: [
      {
        question: 'What is the primary benefit of creating custom hooks in React?',
        type: 'multiple-choice',
        options: [
          { text: 'Reusability and separation of concerns', isCorrect: true },
          { text: 'Better performance than built-in hooks', isCorrect: false },
          { text: 'Avoiding the use of useState', isCorrect: false },
          { text: 'Making components faster', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 60,
        explanation: 'Custom hooks allow you to extract component logic into reusable functions, promoting code reuse and better separation of concerns.'
      },
      {
        question: 'Which naming convention must custom hooks follow?',
        type: 'multiple-choice',
        options: [
          { text: 'Must start with "use"', isCorrect: true },
          { text: 'Must end with "Hook"', isCorrect: false },
          { text: 'Must be in PascalCase', isCorrect: false },
          { text: 'No specific convention required', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 45,
        explanation: 'React custom hooks must start with "use" to follow the Hook naming convention and allow React to properly identify and validate them.'
      },
      {
        question: 'What is hook composition?',
        type: 'multiple-choice',
        options: [
          { text: 'Building complex hooks by combining simpler hooks', isCorrect: true },
          { text: 'Using hooks inside class components', isCorrect: false },
          { text: 'Nesting components with hooks', isCorrect: false },
          { text: 'Creating hooks that return JSX', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 60,
        explanation: 'Hook composition is the practice of building more complex custom hooks by combining multiple simpler hooks together.'
      },
      {
        question: 'When should you NOT create a custom hook?',
        type: 'multiple-choice',
        options: [
          { text: 'When the logic is only used once and not complex', isCorrect: true },
          { text: 'When working with state', isCorrect: false },
          { text: 'When using useEffect', isCorrect: false },
          { text: 'When dealing with API calls', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 60,
        explanation: 'If logic is only used in one place and is simple, creating a custom hook adds unnecessary abstraction. Custom hooks shine when logic needs to be reused.'
      },
      {
        question: 'Can custom hooks use other hooks like useState and useEffect?',
        type: 'multiple-choice',
        options: [
          { text: 'Yes, custom hooks can use any React hooks', isCorrect: true },
          { text: 'No, only built-in hooks can use other hooks', isCorrect: false },
          { text: 'Only if they are marked as "unsafe"', isCorrect: false },
          { text: 'Only useState and useContext', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 45,
        explanation: 'Custom hooks can call any React hooks including useState, useEffect, useContext, and even other custom hooks.'
      }
    ]
  },
  {
    courseId: null,
    courseSlug: 'nodejs-backend',
    moduleWeek: 1,
    title: 'Express.js & REST API Basics',
    description: 'Assess your knowledge of Express.js routing and REST API principles',
    passingScore: 70,
    timeLimit: 12,
    questions: [
      {
        question: 'What is the correct HTTP method for creating a new resource?',
        type: 'multiple-choice',
        options: [
          { text: 'POST', isCorrect: true },
          { text: 'GET', isCorrect: false },
          { text: 'PUT', isCorrect: false },
          { text: 'PATCH', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 30,
        explanation: 'POST is the standard HTTP method for creating new resources in RESTful APIs.'
      },
      {
        question: 'What does middleware do in Express.js?',
        type: 'multiple-choice',
        options: [
          { text: 'Processes requests before they reach route handlers', isCorrect: true },
          { text: 'Only handles errors', isCorrect: false },
          { text: 'Stores data in the database', isCorrect: false },
          { text: 'Renders HTML templates', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 60,
        explanation: 'Middleware functions in Express have access to the request and response objects and can execute code, modify them, or end the request-response cycle.'
      },
      {
        question: 'Which Express method is used to handle all HTTP methods for a route?',
        type: 'multiple-choice',
        options: [
          { text: 'app.all()', isCorrect: true },
          { text: 'app.use()', isCorrect: false },
          { text: 'app.route()', isCorrect: false },
          { text: 'app.any()', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 45,
        explanation: 'app.all() is used to handle all HTTP methods (GET, POST, PUT, DELETE, etc.) for a specific route.'
      },
      {
        question: 'What is the purpose of next() in Express middleware?',
        type: 'multiple-choice',
        options: [
          { text: 'Pass control to the next middleware function', isCorrect: true },
          { text: 'Move to the next route', isCorrect: false },
          { text: 'Skip error handling', isCorrect: false },
          { text: 'Return the response', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 45,
        explanation: 'Calling next() passes control to the next middleware function in the stack. Without it, the request will hang.'
      }
    ]
  },
  {
    courseId: null,
    courseSlug: 'dsa-intensive',
    moduleWeek: 1,
    title: 'Arrays and Two-Pointer Technique',
    description: 'Test your understanding of array manipulation and two-pointer patterns',
    passingScore: 70,
    timeLimit: 20,
    questions: [
      {
        question: 'What is the time complexity of accessing an element in an array by index?',
        type: 'multiple-choice',
        options: [
          { text: 'O(1)', isCorrect: true },
          { text: 'O(n)', isCorrect: false },
          { text: 'O(log n)', isCorrect: false },
          { text: 'O(n²)', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 30,
        explanation: 'Array access by index is O(1) constant time because arrays store elements in contiguous memory locations.'
      },
      {
        question: 'What is the two-pointer technique primarily used for?',
        type: 'multiple-choice',
        options: [
          { text: 'Optimizing search and iteration in sorted/unsorted arrays', isCorrect: true },
          { text: 'Sorting arrays faster', isCorrect: false },
          { text: 'Creating new arrays', isCorrect: false },
          { text: 'Deleting elements', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 60,
        explanation: 'Two-pointer technique uses two pointers moving through an array to solve problems efficiently, often reducing time complexity from O(n²) to O(n).'
      },
      {
        question: 'In the two-pointer technique for palindrome checking, how do the pointers move?',
        type: 'multiple-choice',
        options: [
          { text: 'One from start, one from end, moving towards each other', isCorrect: true },
          { text: 'Both from start, moving at different speeds', isCorrect: false },
          { text: 'Both from end, moving backwards', isCorrect: false },
          { text: 'Randomly jumping positions', isCorrect: false }
        ],
        difficulty: 'easy',
        points: 1,
        timeLimit: 45,
        explanation: 'For palindrome checking, one pointer starts at the beginning and one at the end, comparing characters as they move toward the center.'
      },
      {
        question: 'What is the space complexity of the two-pointer technique?',
        type: 'multiple-choice',
        options: [
          { text: 'O(1)', isCorrect: true },
          { text: 'O(n)', isCorrect: false },
          { text: 'O(log n)', isCorrect: false },
          { text: 'O(n²)', isCorrect: false }
        ],
        difficulty: 'medium',
        points: 2,
        timeLimit: 45,
        explanation: 'Two-pointer technique uses only a constant amount of extra space (the two pointers), making it O(1) space complexity.'
      },
      {
        question: 'Which problem is NOT typically solved with two pointers?',
        type: 'multiple-choice',
        options: [
          { text: 'Finding the maximum element', isCorrect: true },
          { text: 'Removing duplicates from sorted array', isCorrect: false },
          { text: 'Container with most water', isCorrect: false },
          { text: 'Three sum problem', isCorrect: false }
        ],
        difficulty: 'hard',
        points: 3,
        timeLimit: 60,
        explanation: 'Finding the maximum element is a simple linear scan problem that doesn\'t benefit from two pointers. It just needs one pass through the array.'
      }
    ]
  }
];
