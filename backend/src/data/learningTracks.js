// Curated Adaptive Knowledge Tracks
// No web scraping - manually curated high-quality resources

export const learningTracks = [
  {
    title: 'Advanced React Patterns & Performance',
    slug: 'advanced-react',
    description: 'Master advanced React concepts including custom hooks, context optimization, performance tuning, and modern patterns for scalable applications.',
    category: 'coding',
    difficulty: 'advanced',
    estimatedHours: 24,
    weeklyCommitment: 6,
    durationWeeks: 4,
    prerequisites: ['react-basics', 'javascript-advanced'],
    skillTwinImpact: {
      frontend: 20,
      problemSolving: 12,
      codeQuality: 15
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
    tags: ['react', 'javascript', 'frontend', 'performance', 'hooks'],
    modules: [
      {
        week: 1,
        topic: 'Custom Hooks & Composition',
        hours: 6,
        learningObjectives: [
          'Create reusable custom hooks',
          'Implement hook composition patterns',
          'Handle complex state logic'
        ],
        practiceProjects: ['Build a custom useForm hook', 'Create useAsync data fetching hook']
      },
      {
        week: 2,
        topic: 'Context API & State Management',
        hours: 6,
        learningObjectives: [
          'Optimize context re-renders',
          'Implement context splitting',
          'Compare Redux vs Context patterns'
        ],
        practiceProjects: ['Build theme system with context', 'Implement auth context with persistence']
      },
      {
        week: 3,
        topic: 'Performance Optimization',
        hours: 6,
        learningObjectives: [
          'Master React.memo and useMemo',
          'Implement code splitting',
          'Optimize bundle size'
        ],
        practiceProjects: ['Profile and optimize large list rendering', 'Implement lazy loading routes']
      },
      {
        week: 4,
        topic: 'Advanced Patterns & Testing',
        hours: 6,
        learningObjectives: [
          'Implement render props and HOCs',
          'Use React Testing Library effectively',
          'Test custom hooks'
        ],
        practiceProjects: ['Build compound component pattern', 'Write comprehensive test suite']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=3XaXKiXtNjw',
        title: 'React Advanced Patterns - Jack Herrington',
        duration: '3h 45m'
      },
      {
        type: 'docs',
        url: 'https://react.dev/learn',
        title: 'React Official Documentation',
        description: 'Advanced sections on hooks and patterns'
      },
      {
        type: 'article',
        url: 'https://kentcdodds.com/blog/application-state-management-with-react',
        title: 'Application State Management with React - Kent C. Dodds'
      },
      {
        type: 'github',
        url: 'https://github.com/alan2207/bulletproof-react',
        title: 'Bulletproof React - Production Patterns',
        description: 'Comprehensive React architecture guide'
      }
    ]
  },

  {
    title: 'Node.js Backend Mastery',
    slug: 'nodejs-backend',
    description: 'Build production-grade REST APIs with Node.js, Express, MongoDB, authentication, testing, and deployment best practices.',
    category: 'coding',
    difficulty: 'intermediate',
    estimatedHours: 30,
    weeklyCommitment: 6,
    durationWeeks: 5,
    prerequisites: ['javascript-basics', 'async-programming'],
    skillTwinImpact: {
      backend: 25,
      databases: 18,
      apiDesign: 20,
      security: 15
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=400',
    tags: ['nodejs', 'express', 'mongodb', 'api', 'backend'],
    modules: [
      {
        week: 1,
        topic: 'Express & REST API Fundamentals',
        hours: 6,
        learningObjectives: ['Build RESTful routes', 'Implement middleware', 'Error handling'],
        practiceProjects: ['Create basic CRUD API', 'Build middleware chain']
      },
      {
        week: 2,
        topic: 'MongoDB & Mongoose',
        hours: 6,
        learningObjectives: ['Schema design', 'Relationships', 'Aggregations'],
        practiceProjects: ['Design complex schemas', 'Implement data validation']
      },
      {
        week: 3,
        topic: 'Authentication & Security',
        hours: 6,
        learningObjectives: ['JWT authentication', 'Password hashing', 'Authorization'],
        practiceProjects: ['Build auth system', 'Implement role-based access']
      },
      {
        week: 4,
        topic: 'Testing & Error Handling',
        hours: 6,
        learningObjectives: ['Unit testing', 'Integration tests', 'Error strategies'],
        practiceProjects: ['Write comprehensive tests', 'Build error handling system']
      },
      {
        week: 5,
        topic: 'Deployment & Performance',
        hours: 6,
        learningObjectives: ['PM2 process management', 'Caching strategies', 'Production deployment'],
        practiceProjects: ['Deploy to production', 'Implement Redis caching']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
        title: 'Node.js Full Course - freeCodeCamp',
        duration: '8h 16m'
      },
      {
        type: 'docs',
        url: 'https://expressjs.com/en/guide/routing.html',
        title: 'Express.js Official Guide'
      },
      {
        type: 'docs',
        url: 'https://mongoosejs.com/docs/guide.html',
        title: 'Mongoose Documentation'
      },
      {
        type: 'github',
        url: 'https://github.com/goldbergyoni/nodebestpractices',
        title: 'Node.js Best Practices',
        description: '100+ best practices for Node.js'
      }
    ]
  },

  {
    title: 'Data Structures & Algorithms Intensive',
    slug: 'dsa-intensive',
    description: 'Master essential data structures and algorithms for coding interviews. Includes pattern recognition, complexity analysis, and problem-solving strategies.',
    category: 'coding',
    difficulty: 'intermediate',
    estimatedHours: 40,
    weeklyCommitment: 8,
    durationWeeks: 5,
    prerequisites: ['programming-basics'],
    skillTwinImpact: {
      problemSolving: 30,
      algorithms: 35,
      codingInterview: 25
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=400',
    tags: ['dsa', 'algorithms', 'interview-prep', 'leetcode'],
    modules: [
      {
        week: 1,
        topic: 'Arrays, Strings & Hashing',
        hours: 8,
        learningObjectives: ['Two-pointer technique', 'Sliding window', 'Hash tables'],
        practiceProjects: ['Solve 20 array problems', 'Master string manipulation']
      },
      {
        week: 2,
        topic: 'Linked Lists, Stacks & Queues',
        hours: 8,
        learningObjectives: ['Pointer manipulation', 'Fast/slow pointers', 'Stack applications'],
        practiceProjects: ['Implement all data structures', 'Solve 15 problems']
      },
      {
        week: 3,
        topic: 'Trees & Graphs',
        hours: 8,
        learningObjectives: ['DFS/BFS traversals', 'Binary search trees', 'Graph algorithms'],
        practiceProjects: ['Build tree from scratch', 'Solve graph problems']
      },
      {
        week: 4,
        topic: 'Dynamic Programming & Recursion',
        hours: 8,
        learningObjectives: ['Memoization', 'Tabulation', 'Recursion patterns'],
        practiceProjects: ['Solve classic DP problems', 'Master recursion']
      },
      {
        week: 5,
        topic: 'Advanced Topics & Mock Interviews',
        hours: 8,
        learningObjectives: ['Binary search', 'Backtracking', 'System design basics'],
        practiceProjects: ['Take 5 mock interviews', 'Solve hard problems']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/c/NeetCode',
        title: 'NeetCode - DSA Patterns',
        description: 'Visual explanations of 150+ problems'
      },
      {
        type: 'practice',
        url: 'https://leetcode.com/studyplan/',
        title: 'LeetCode Study Plans'
      },
      {
        type: 'docs',
        url: 'https://www.geeksforgeeks.org/data-structures/',
        title: 'GeeksforGeeks DSA Guide'
      },
      {
        type: 'github',
        url: 'https://github.com/TheAlgorithms/JavaScript',
        title: 'JavaScript Algorithms Implementation'
      }
    ]
  },

  {
    title: 'System Design Fundamentals',
    slug: 'system-design',
    description: 'Learn to design scalable systems covering databases, caching, load balancing, microservices, and real-world architecture patterns.',
    category: 'tech',
    difficulty: 'advanced',
    estimatedHours: 32,
    weeklyCommitment: 8,
    durationWeeks: 4,
    prerequisites: ['backend-basics', 'databases'],
    skillTwinImpact: {
      systemDesign: 30,
      architecture: 25,
      scalability: 20
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400',
    tags: ['system-design', 'architecture', 'scalability', 'interviews'],
    modules: [
      {
        week: 1,
        topic: 'Fundamentals & CAP Theorem',
        hours: 8,
        learningObjectives: ['CAP theorem', 'Load balancing', 'Horizontal vs vertical scaling'],
        practiceProjects: ['Design URL shortener', 'Design rate limiter']
      },
      {
        week: 2,
        topic: 'Databases & Caching',
        hours: 8,
        learningObjectives: ['SQL vs NoSQL', 'Caching strategies', 'Database sharding'],
        practiceProjects: ['Design Instagram backend', 'Design caching layer']
      },
      {
        week: 3,
        topic: 'Microservices & Message Queues',
        hours: 8,
        learningObjectives: ['Service decomposition', 'Event-driven architecture', 'Queue systems'],
        practiceProjects: ['Design Uber backend', 'Design notification system']
      },
      {
        week: 4,
        topic: 'Real-world Systems',
        hours: 8,
        learningObjectives: ['CDN design', 'Search systems', 'Real-time features'],
        practiceProjects: ['Design Twitter', 'Design YouTube', 'Design Whatsapp']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/c/SystemDesignInterview',
        title: 'System Design Interview Channel'
      },
      {
        type: 'book',
        url: 'https://github.com/donnemartin/system-design-primer',
        title: 'System Design Primer',
        description: 'Comprehensive GitHub guide'
      },
      {
        type: 'docs',
        url: 'https://aws.amazon.com/architecture/well-architected/',
        title: 'AWS Well-Architected Framework'
      }
    ]
  },

  {
    title: 'AI/ML for Developers',
    slug: 'ai-ml-basics',
    description: 'Practical introduction to AI and machine learning for software developers. Focus on using AI APIs, building ML-powered features, and understanding LLMs.',
    category: 'ai-ml',
    difficulty: 'intermediate',
    estimatedHours: 28,
    weeklyCommitment: 7,
    durationWeeks: 4,
    prerequisites: ['python-basics', 'math-basics'],
    skillTwinImpact: {
      ai: 25,
      python: 15,
      innovation: 20
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400',
    tags: ['ai', 'ml', 'python', 'llm', 'api'],
    modules: [
      {
        week: 1,
        topic: 'AI APIs & Integration',
        hours: 7,
        learningObjectives: ['Use OpenAI API', 'Gemini API', 'Build AI-powered features'],
        practiceProjects: ['Build chatbot', 'Create AI content generator']
      },
      {
        week: 2,
        topic: 'Prompt Engineering & LLMs',
        hours: 7,
        learningObjectives: ['Write effective prompts', 'Function calling', 'RAG basics'],
        practiceProjects: ['Build Q&A system', 'Create code assistant']
      },
      {
        week: 3,
        topic: 'ML Basics & Python Libraries',
        hours: 7,
        learningObjectives: ['NumPy/Pandas', 'Scikit-learn', 'Model training basics'],
        practiceProjects: ['Train classification model', 'Build prediction system']
      },
      {
        week: 4,
        topic: 'Real-world AI Applications',
        hours: 7,
        learningObjectives: ['Image recognition', 'Text analysis', 'Recommendation systems'],
        practiceProjects: ['Build recommendation engine', 'Create sentiment analyzer']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=aircAruvnKk',
        title: '3Blue1Brown - Neural Networks',
        duration: '1h series'
      },
      {
        type: 'docs',
        url: 'https://platform.openai.com/docs/introduction',
        title: 'OpenAI API Documentation'
      },
      {
        type: 'docs',
        url: 'https://ai.google.dev/docs',
        title: 'Google Gemini AI Documentation'
      },
      {
        type: 'practice',
        url: 'https://www.kaggle.com/learn',
        title: 'Kaggle Learn - Free Courses'
      }
    ]
  },

  {
    title: 'Product Management for Engineers',
    slug: 'product-management',
    description: 'Learn product thinking, user research, prioritization frameworks, and product strategy to become a more effective engineer or transition to PM.',
    category: 'business',
    difficulty: 'beginner',
    estimatedHours: 20,
    weeklyCommitment: 5,
    durationWeeks: 4,
    prerequisites: [],
    skillTwinImpact: {
      product: 25,
      communication: 18,
      strategy: 20
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400',
    tags: ['product', 'management', 'strategy', 'business'],
    modules: [
      {
        week: 1,
        topic: 'Product Thinking & User Research',
        hours: 5,
        learningObjectives: ['User personas', 'User interviews', 'Problem validation'],
        practiceProjects: ['Conduct 5 user interviews', 'Create user persona']
      },
      {
        week: 2,
        topic: 'Prioritization & Roadmapping',
        hours: 5,
        learningObjectives: ['RICE framework', 'Roadmap creation', 'Stakeholder management'],
        practiceProjects: ['Build product roadmap', 'Prioritize features']
      },
      {
        week: 3,
        topic: 'Metrics & Analytics',
        hours: 5,
        learningObjectives: ['Define KPIs', 'A/B testing', 'Data-driven decisions'],
        practiceProjects: ['Design metrics dashboard', 'Plan A/B test']
      },
      {
        week: 4,
        topic: 'Product Strategy & Launch',
        hours: 5,
        learningObjectives: ['Go-to-market strategy', 'Product launches', 'Iteration'],
        practiceProjects: ['Create launch plan', 'Write PRD document']
      }
    ],
    resources: [
      {
        type: 'article',
        url: 'https://www.lennysnewsletter.com/',
        title: "Lenny's Newsletter - Product Management"
      },
      {
        type: 'youtube',
        url: 'https://www.youtube.com/c/LennysPodcast',
        title: "Lenny's Podcast - PM Interviews"
      },
      {
        type: 'docs',
        url: 'https://www.productplan.com/learn/product-management-frameworks/',
        title: 'Product Management Frameworks'
      }
    ]
  },

  {
    title: 'DevOps & Cloud Essentials',
    slug: 'devops-cloud',
    description: 'Master Docker, Kubernetes, CI/CD pipelines, AWS basics, and modern DevOps practices for deploying and scaling applications.',
    category: 'devops',
    difficulty: 'intermediate',
    estimatedHours: 28,
    weeklyCommitment: 7,
    durationWeeks: 4,
    prerequisites: ['linux-basics', 'backend-basics'],
    skillTwinImpact: {
      devops: 30,
      cloud: 25,
      deployment: 20
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=400',
    tags: ['devops', 'docker', 'kubernetes', 'aws', 'ci-cd'],
    modules: [
      {
        week: 1,
        topic: 'Docker & Containerization',
        hours: 7,
        learningObjectives: ['Docker fundamentals', 'Dockerfile optimization', 'Docker Compose'],
        practiceProjects: ['Containerize applications', 'Multi-container setup']
      },
      {
        week: 2,
        topic: 'CI/CD Pipelines',
        hours: 7,
        learningObjectives: ['GitHub Actions', 'Automated testing', 'Deployment automation'],
        practiceProjects: ['Build CI/CD pipeline', 'Auto-deploy to production']
      },
      {
        week: 3,
        topic: 'AWS & Cloud Basics',
        hours: 7,
        learningObjectives: ['EC2, S3, RDS', 'IAM & security', 'Cloud architecture'],
        practiceProjects: ['Deploy app on AWS', 'Set up database']
      },
      {
        week: 4,
        topic: 'Kubernetes & Orchestration',
        hours: 7,
        learningObjectives: ['K8s basics', 'Deployments & services', 'Scaling'],
        practiceProjects: ['Deploy to Kubernetes', 'Configure auto-scaling']
      }
    ],
    resources: [
      {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=3c-iBn73dDE',
        title: 'Docker Tutorial for Beginners - TechWorld with Nana',
        duration: '3h'
      },
      {
        type: 'docs',
        url: 'https://docs.docker.com/get-started/',
        title: 'Docker Official Documentation'
      },
      {
        type: 'docs',
        url: 'https://kubernetes.io/docs/tutorials/',
        title: 'Kubernetes Tutorials'
      },
      {
        type: 'practice',
        url: 'https://aws.amazon.com/getting-started/',
        title: 'AWS Getting Started Resources'
      }
    ]
  },

  {
    title: 'React Native Mobile Development',
    slug: 'react-native',
    description: 'Build cross-platform mobile apps with React Native. Learn navigation, native modules, performance optimization, and app deployment.',
    category: 'mobile',
    difficulty: 'intermediate',
    estimatedHours: 30,
    weeklyCommitment: 6,
    durationWeeks: 5,
    prerequisites: ['react-basics', 'javascript'],
    skillTwinImpact: {
      mobile: 30,
      frontend: 15,
      crossPlatform: 25
    },
    thumbnailUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400',
    tags: ['react-native', 'mobile', 'ios', 'android', 'cross-platform'],
    modules: [
      {
        week: 1,
        topic: 'React Native Fundamentals',
        hours: 6,
        learningObjectives: ['Components', 'Styling', 'Layout with Flexbox'],
        practiceProjects: ['Build UI screens', 'Create reusable components']
      },
      {
        week: 2,
        topic: 'Navigation & State Management',
        hours: 6,
        learningObjectives: ['React Navigation', 'Redux/Context', 'Deep linking'],
        practiceProjects: ['Multi-screen navigation', 'Global state setup']
      },
      {
        week: 3,
        topic: 'Native Features & APIs',
        hours: 6,
        learningObjectives: ['Camera', 'Location', 'Push notifications', 'Storage'],
        practiceProjects: ['Build camera app', 'Implement maps integration']
      },
      {
        week: 4,
        topic: 'Performance & Optimization',
        hours: 6,
        learningObjectives: ['FlatList optimization', 'Image caching', 'App profiling'],
        practiceProjects: ['Optimize large lists', 'Reduce bundle size']
      },
      {
        week: 5,
        topic: 'Testing & Deployment',
        hours: 6,
        learningObjectives: ['Jest testing', 'App Store submission', 'Play Store release'],
        practiceProjects: ['Write tests', 'Deploy to stores']
      }
    ],
    resources: [
      {
        type: 'docs',
        url: 'https://reactnative.dev/docs/getting-started',
        title: 'React Native Official Docs'
      },
      {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=0-S5a0eXPoc',
        title: 'React Native Tutorial - Programming with Mosh',
        duration: '6h'
      },
      {
        type: 'github',
        url: 'https://github.com/infinitered/ignite',
        title: 'Ignite - React Native Boilerplate'
      }
    ]
  }
];

// Helper function to get course by slug
export const getCourseBySlug = (slug) => {
  return learningTracks.find(course => course.slug === slug);
};

// Helper function to get courses by category
export const getCoursesByCategory = (category) => {
  return learningTracks.filter(course => course.category === category);
};

// Helper function to get courses by difficulty
export const getCoursesByDifficulty = (difficulty) => {
  return learningTracks.filter(course => course.difficulty === difficulty);
};
