// Pre-built curated learning resources for common skills
// Organized by skill name with resources in recommended learning order

export const learningResources = {
  'JavaScript': [
    {
      id: 'js-1',
      category: 'doc',
      title: 'MDN JavaScript Guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
      provider: 'MDN Web Docs',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Comprehensive official guide covering all JavaScript fundamentals',
      order: 1
    },
    {
      id: 'js-2',
      category: 'video',
      title: 'JavaScript Crash Course for Beginners',
      url: 'https://www.youtube.com/watch?v=hdI2bqOjy3c',
      provider: 'YouTube - Traversy Media',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Full JavaScript course covering variables, functions, DOM manipulation',
      order: 2
    },
    {
      id: 'js-3',
      category: 'interactive',
      title: 'JavaScript.info Tutorial',
      url: 'https://javascript.info/',
      provider: 'JavaScript.info',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Modern JavaScript tutorial with interactive examples',
      order: 3
    },
    {
      id: 'js-4',
      category: 'article',
      title: '33 JavaScript Concepts Every Developer Should Know',
      url: 'https://github.com/leonardomso/33-js-concepts',
      provider: 'GitHub',
      difficulty: 'intermediate',
      estimatedMinutes: 60,
      description: 'Curated list of 33 essential JS concepts with resources',
      order: 4
    },
    {
      id: 'js-5',
      category: 'cheatsheet',
      title: 'JavaScript Cheat Sheet',
      url: 'https://htmlcheatsheet.com/js/',
      provider: 'HTML Cheat Sheet',
      difficulty: 'beginner',
      estimatedMinutes: 15,
      description: 'Quick reference for JavaScript syntax and methods',
      order: 5
    },
    {
      id: 'js-6',
      category: 'interactive',
      title: 'FreeCodeCamp JavaScript Course',
      url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/',
      provider: 'FreeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 120,
      description: 'Hands-on interactive JavaScript exercises',
      order: 6
    }
  ],

  'TypeScript': [
    {
      id: 'ts-1',
      category: 'doc',
      title: 'TypeScript Handbook',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      provider: 'Official TypeScript',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Official TypeScript documentation and handbook',
      order: 1
    },
    {
      id: 'ts-2',
      category: 'video',
      title: 'TypeScript Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=30LWjhZzg50',
      provider: 'YouTube - Dave Gray',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Complete TypeScript tutorial from basics to advanced',
      order: 2
    },
    {
      id: 'ts-3',
      category: 'interactive',
      title: 'TypeScript Playground',
      url: 'https://www.typescriptlang.org/play',
      provider: 'Official TypeScript',
      difficulty: 'beginner',
      estimatedMinutes: 30,
      description: 'Interactive TypeScript editor to practice in browser',
      order: 3
    },
    {
      id: 'ts-4',
      category: 'article',
      title: 'TypeScript for JavaScript Programmers',
      url: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html',
      provider: 'Official TypeScript',
      difficulty: 'beginner',
      estimatedMinutes: 15,
      description: 'Quick intro to TypeScript for JS developers',
      order: 4
    },
    {
      id: 'ts-5',
      category: 'cheatsheet',
      title: 'TypeScript Cheat Sheet',
      url: 'https://www.typescriptlang.org/cheatsheets',
      provider: 'Official TypeScript',
      difficulty: 'intermediate',
      estimatedMinutes: 20,
      description: 'Official TypeScript cheat sheets for quick reference',
      order: 5
    },
    {
      id: 'ts-6',
      category: 'interactive',
      title: 'Type Challenges',
      url: 'https://github.com/type-challenges/type-challenges',
      provider: 'GitHub',
      difficulty: 'advanced',
      estimatedMinutes: 90,
      description: 'Collection of TypeScript type challenges',
      order: 6
    }
  ],

  'React': [
    {
      id: 'react-1',
      category: 'doc',
      title: 'React Official Tutorial',
      url: 'https://react.dev/learn',
      provider: 'React.dev',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Official React tutorial with interactive examples',
      order: 1
    },
    {
      id: 'react-2',
      category: 'video',
      title: 'React JS Full Course 2024',
      url: 'https://www.youtube.com/watch?v=CgkZ7MvWUAA',
      provider: 'YouTube - Bro Code',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Complete React course covering hooks, state, and components',
      order: 2
    },
    {
      id: 'react-3',
      category: 'article',
      title: 'Thinking in React',
      url: 'https://react.dev/learn/thinking-in-react',
      provider: 'React.dev',
      difficulty: 'beginner',
      estimatedMinutes: 30,
      description: 'Learn the React mental model for building UIs',
      order: 3
    },
    {
      id: 'react-4',
      category: 'interactive',
      title: 'React Tutorial - Tic Tac Toe',
      url: 'https://react.dev/learn/tutorial-tic-tac-toe',
      provider: 'React.dev',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Build a tic-tac-toe game while learning React fundamentals',
      order: 4
    },
    {
      id: 'react-5',
      category: 'cheatsheet',
      title: 'React Hooks Cheat Sheet',
      url: 'https://react.dev/reference/react',
      provider: 'React.dev',
      difficulty: 'intermediate',
      estimatedMinutes: 20,
      description: 'Quick reference for all React hooks',
      order: 5
    },
    {
      id: 'react-6',
      category: 'video',
      title: 'React Hooks Explained',
      url: 'https://www.youtube.com/watch?v=TNhaISOUy6Q',
      provider: 'YouTube - Fireship',
      difficulty: 'intermediate',
      estimatedMinutes: 15,
      description: '10 React hooks explained in 10 minutes',
      order: 6
    }
  ],

  'Python': [
    {
      id: 'py-1',
      category: 'doc',
      title: 'Python Official Tutorial',
      url: 'https://docs.python.org/3/tutorial/',
      provider: 'Python.org',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Official Python tutorial covering all basics',
      order: 1
    },
    {
      id: 'py-2',
      category: 'video',
      title: 'Python Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=eWRfhZUzrAc',
      provider: 'YouTube - freeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 120,
      description: 'Complete Python programming course for beginners',
      order: 2
    },
    {
      id: 'py-3',
      category: 'interactive',
      title: 'Learn Python - Codecademy',
      url: 'https://www.codecademy.com/learn/learn-python-3',
      provider: 'Codecademy',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Interactive Python course with hands-on exercises',
      order: 3
    },
    {
      id: 'py-4',
      category: 'article',
      title: 'Real Python Tutorials',
      url: 'https://realpython.com/start-here/',
      provider: 'Real Python',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Curated Python learning path for beginners',
      order: 4
    },
    {
      id: 'py-5',
      category: 'cheatsheet',
      title: 'Python Cheat Sheet',
      url: 'https://www.pythoncheatsheet.org/',
      provider: 'Python Cheat Sheet',
      difficulty: 'beginner',
      estimatedMinutes: 15,
      description: 'Comprehensive Python quick reference',
      order: 5
    },
    {
      id: 'py-6',
      category: 'interactive',
      title: 'Practice Python',
      url: 'https://www.practicepython.org/',
      provider: 'Practice Python',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Python exercises for beginners',
      order: 6
    }
  ],

  'Algorithms': [
    {
      id: 'algo-1',
      category: 'video',
      title: 'Data Structures & Algorithms Full Course',
      url: 'https://www.youtube.com/watch?v=8hly31xKli0',
      provider: 'YouTube - freeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 120,
      description: 'Complete DSA course with visualizations',
      order: 1
    },
    {
      id: 'algo-2',
      category: 'interactive',
      title: 'VisuAlgo',
      url: 'https://visualgo.net/',
      provider: 'VisuAlgo',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Visualize data structures and algorithms step by step',
      order: 2
    },
    {
      id: 'algo-3',
      category: 'doc',
      title: 'Big-O Cheat Sheet',
      url: 'https://www.bigocheatsheet.com/',
      provider: 'Big-O Cheat Sheet',
      difficulty: 'beginner',
      estimatedMinutes: 20,
      description: 'Time and space complexity reference',
      order: 3
    },
    {
      id: 'algo-4',
      category: 'interactive',
      title: 'LeetCode Easy Problems',
      url: 'https://leetcode.com/problemset/all/?difficulty=EASY',
      provider: 'LeetCode',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Start with easy coding problems to build foundation',
      order: 4
    },
    {
      id: 'algo-5',
      category: 'article',
      title: 'Algorithms Explained',
      url: 'https://www.programiz.com/dsa',
      provider: 'Programiz',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'DSA tutorials with clear explanations',
      order: 5
    },
    {
      id: 'algo-6',
      category: 'video',
      title: 'NeetCode - DSA for Beginners',
      url: 'https://www.youtube.com/watch?v=0K_eZGS5NsU',
      provider: 'YouTube - NeetCode',
      difficulty: 'intermediate',
      estimatedMinutes: 30,
      description: 'How to learn DSA efficiently',
      order: 6
    }
  ],

  'Data Structures': [
    {
      id: 'ds-1',
      category: 'video',
      title: 'Data Structures Easy to Advanced',
      url: 'https://www.youtube.com/watch?v=RBSGKlAvoiM',
      provider: 'YouTube - freeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 120,
      description: 'Comprehensive data structures course',
      order: 1
    },
    {
      id: 'ds-2',
      category: 'interactive',
      title: 'Data Structure Visualizations',
      url: 'https://www.cs.usfca.edu/~galles/visualization/Algorithms.html',
      provider: 'USF',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Interactive visualizations for all data structures',
      order: 2
    },
    {
      id: 'ds-3',
      category: 'article',
      title: 'GeeksforGeeks Data Structures',
      url: 'https://www.geeksforgeeks.org/data-structures/',
      provider: 'GeeksforGeeks',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Complete DSA tutorial with code examples',
      order: 3
    },
    {
      id: 'ds-4',
      category: 'cheatsheet',
      title: 'Data Structures Cheat Sheet',
      url: 'https://www.interviewcake.com/data-structures-reference',
      provider: 'Interview Cake',
      difficulty: 'beginner',
      estimatedMinutes: 15,
      description: 'Quick reference for all data structures',
      order: 4
    }
  ],

  'Node.js': [
    {
      id: 'node-1',
      category: 'doc',
      title: 'Node.js Official Getting Started',
      url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
      provider: 'Node.js',
      difficulty: 'beginner',
      estimatedMinutes: 30,
      description: 'Official introduction to Node.js',
      order: 1
    },
    {
      id: 'node-2',
      category: 'video',
      title: 'Node.js Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=f2EqECiTBL8',
      provider: 'YouTube - Dave Gray',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Complete Node.js tutorial from scratch',
      order: 2
    },
    {
      id: 'node-3',
      category: 'interactive',
      title: 'NodeSchool Workshops',
      url: 'https://nodeschool.io/',
      provider: 'NodeSchool',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Interactive Node.js lessons',
      order: 3
    },
    {
      id: 'node-4',
      category: 'article',
      title: 'Node.js Best Practices',
      url: 'https://github.com/goldbergyoni/nodebestpractices',
      provider: 'GitHub',
      difficulty: 'intermediate',
      estimatedMinutes: 45,
      description: 'Comprehensive Node.js best practices guide',
      order: 4
    }
  ],

  'SQL': [
    {
      id: 'sql-1',
      category: 'interactive',
      title: 'SQLBolt - Learn SQL',
      url: 'https://sqlbolt.com/',
      provider: 'SQLBolt',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Interactive SQL tutorials with exercises',
      order: 1
    },
    {
      id: 'sql-2',
      category: 'video',
      title: 'SQL Full Course for Beginners',
      url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
      provider: 'YouTube - freeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 90,
      description: 'Complete SQL tutorial covering all basics',
      order: 2
    },
    {
      id: 'sql-3',
      category: 'interactive',
      title: 'SQL Murder Mystery',
      url: 'https://mystery.knightlab.com/',
      provider: 'Knight Lab',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Learn SQL by solving a murder mystery',
      order: 3
    },
    {
      id: 'sql-4',
      category: 'cheatsheet',
      title: 'SQL Cheat Sheet',
      url: 'https://www.sqltutorial.org/sql-cheat-sheet/',
      provider: 'SQL Tutorial',
      difficulty: 'beginner',
      estimatedMinutes: 15,
      description: 'Quick reference for SQL commands',
      order: 4
    }
  ],

  'System Design': [
    {
      id: 'sd-1',
      category: 'video',
      title: 'System Design Primer',
      url: 'https://www.youtube.com/watch?v=FSR1s2b-l_I',
      provider: 'YouTube - Gaurav Sen',
      difficulty: 'beginner',
      estimatedMinutes: 30,
      description: 'Introduction to system design concepts',
      order: 1
    },
    {
      id: 'sd-2',
      category: 'doc',
      title: 'System Design Primer GitHub',
      url: 'https://github.com/donnemartin/system-design-primer',
      provider: 'GitHub',
      difficulty: 'intermediate',
      estimatedMinutes: 120,
      description: 'Comprehensive system design study guide',
      order: 2
    },
    {
      id: 'sd-3',
      category: 'article',
      title: 'Designing Data-Intensive Applications Summary',
      url: 'https://github.com/keyvanakbary/learning-notes/blob/master/books/designing-data-intensive-applications.md',
      provider: 'GitHub',
      difficulty: 'advanced',
      estimatedMinutes: 60,
      description: 'Notes from the essential system design book',
      order: 3
    },
    {
      id: 'sd-4',
      category: 'interactive',
      title: 'System Design Interview Questions',
      url: 'https://www.designgurus.io/blog/system-design-interview-fundamentals',
      provider: 'Design Gurus',
      difficulty: 'intermediate',
      estimatedMinutes: 45,
      description: 'Common system design interview questions',
      order: 4
    }
  ],

  'Git': [
    {
      id: 'git-1',
      category: 'interactive',
      title: 'Learn Git Branching',
      url: 'https://learngitbranching.js.org/',
      provider: 'Learn Git Branching',
      difficulty: 'beginner',
      estimatedMinutes: 45,
      description: 'Interactive Git tutorial with visual exercises',
      order: 1
    },
    {
      id: 'git-2',
      category: 'doc',
      title: 'Git Official Documentation',
      url: 'https://git-scm.com/doc',
      provider: 'Git SCM',
      difficulty: 'beginner',
      estimatedMinutes: 30,
      description: 'Official Git reference and tutorials',
      order: 2
    },
    {
      id: 'git-3',
      category: 'video',
      title: 'Git & GitHub Crash Course',
      url: 'https://www.youtube.com/watch?v=RGOj5yH7evk',
      provider: 'YouTube - freeCodeCamp',
      difficulty: 'beginner',
      estimatedMinutes: 60,
      description: 'Complete Git tutorial for beginners',
      order: 3
    },
    {
      id: 'git-4',
      category: 'cheatsheet',
      title: 'Git Cheat Sheet',
      url: 'https://education.github.com/git-cheat-sheet-education.pdf',
      provider: 'GitHub Education',
      difficulty: 'beginner',
      estimatedMinutes: 10,
      description: 'Official GitHub Git cheat sheet',
      order: 4
    }
  ]
};

// Helper function to get resources for a skill
export const getResourcesForSkill = (skillName) => {
  // Normalize skill name for matching
  const normalizedName = skillName.trim();
  
  // Try exact match first
  if (learningResources[normalizedName]) {
    return learningResources[normalizedName];
  }
  
  // Try case-insensitive match
  const lowerName = normalizedName.toLowerCase();
  for (const [key, value] of Object.entries(learningResources)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }
  
  // Try partial match
  for (const [key, value] of Object.entries(learningResources)) {
    if (lowerName.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerName)) {
      return value;
    }
  }
  
  return null;
};

// Get list of all supported skills
export const getSupportedSkills = () => Object.keys(learningResources);

export default learningResources;
