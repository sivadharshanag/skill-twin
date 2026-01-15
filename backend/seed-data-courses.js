import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skilltwin';

// Course Schema
const resourceSchema = new mongoose.Schema({
  type: { type: String, enum: ['youtube', 'docs', 'article', 'practice', 'github', 'video', 'book'] },
  url: String,
  title: String,
  duration: String,
  description: String
});

const moduleSchema = new mongoose.Schema({
  week: Number,
  topic: String,
  hours: Number,
  resources: [resourceSchema],
  learningObjectives: [String],
  practiceProjects: [String]
});

const courseSchema = new mongoose.Schema({
  title: String,
  slug: String,
  description: String,
  category: String,
  difficulty: String,
  estimatedHours: Number,
  weeklyCommitment: Number,
  durationWeeks: Number,
  prerequisites: [String],
  skillTwinImpact: Map,
  modules: [moduleSchema],
  tags: [String],
  thumbnailUrl: String,
  isActive: Boolean,
  enrolledCount: Number,
  completionRate: Number,
  createdBy: String
}, { timestamps: true });

const Course = mongoose.model('Course', courseSchema);

// Data Science/Analyst courses to add
const dataAnalystCourses = [
  {
    title: 'Python for Data Analysis',
    slug: 'python-data-analysis',
    description: 'Master Python for data manipulation, cleaning, and analysis using Pandas, NumPy, and real-world datasets. Perfect for aspiring data analysts.',
    category: 'data-science',
    difficulty: 'beginner',
    estimatedHours: 25,
    weeklyCommitment: 5,
    durationWeeks: 5,
    prerequisites: [],
    skillTwinImpact: { python: 20, dataAnalysis: 25, pandas: 20 },
    tags: ['python', 'pandas', 'numpy', 'data-analysis', 'data-science'],
    thumbnailUrl: '/images/courses/python-data.png',
    isActive: true,
    enrolledCount: 156,
    completionRate: 78,
    createdBy: 'system',
    modules: [
      { week: 1, topic: 'Python Basics for Data', hours: 5, learningObjectives: ['Variables', 'Data types', 'Lists', 'Dictionaries'], practiceProjects: ['Basic data structure exercises'] },
      { week: 2, topic: 'NumPy Fundamentals', hours: 5, learningObjectives: ['Arrays', 'Matrix operations', 'Statistical functions'], practiceProjects: ['Array manipulation exercises'] },
      { week: 3, topic: 'Pandas DataFrames', hours: 5, learningObjectives: ['DataFrames', 'Series', 'Data selection', 'Filtering'], practiceProjects: ['Sales data analysis'] },
      { week: 4, topic: 'Data Cleaning Techniques', hours: 5, learningObjectives: ['Missing values', 'Duplicates', 'Data transformation'], practiceProjects: ['Clean messy dataset'] },
      { week: 5, topic: 'Exploratory Data Analysis', hours: 5, learningObjectives: ['EDA process', 'Statistical analysis', 'Insights generation'], practiceProjects: ['Complete EDA on real dataset'] }
    ]
  },
  {
    title: 'SQL for Data Analysts',
    slug: 'sql-data-analysts',
    description: 'Learn SQL from scratch and master advanced queries, joins, subqueries, and window functions essential for data analysis roles.',
    category: 'data-science',
    difficulty: 'beginner',
    estimatedHours: 20,
    weeklyCommitment: 4,
    durationWeeks: 5,
    prerequisites: [],
    skillTwinImpact: { sql: 30, database: 15, dataAnalysis: 15 },
    tags: ['sql', 'database', 'queries', 'data-analysis', 'postgresql'],
    thumbnailUrl: '/images/courses/sql-analysis.png',
    isActive: true,
    enrolledCount: 234,
    completionRate: 82,
    createdBy: 'system',
    modules: [
      { week: 1, topic: 'SQL Basics & SELECT', hours: 4, learningObjectives: ['SELECT statements', 'WHERE clause', 'ORDER BY', 'LIMIT'], practiceProjects: ['Basic query exercises'] },
      { week: 2, topic: 'Filtering & Aggregations', hours: 4, learningObjectives: ['GROUP BY', 'HAVING', 'COUNT/SUM/AVG', 'Date functions'], practiceProjects: ['Sales aggregation report'] },
      { week: 3, topic: 'JOINs Mastery', hours: 4, learningObjectives: ['INNER JOIN', 'LEFT/RIGHT JOIN', 'Multiple table joins'], practiceProjects: ['Multi-table analysis'] },
      { week: 4, topic: 'Subqueries & CTEs', hours: 4, learningObjectives: ['Subqueries', 'Common Table Expressions', 'Nested queries'], practiceProjects: ['Complex query challenges'] },
      { week: 5, topic: 'Window Functions', hours: 4, learningObjectives: ['ROW_NUMBER', 'RANK', 'Running totals', 'Moving averages'], practiceProjects: ['Analytics dashboard queries'] }
    ]
  },
  {
    title: 'Data Visualization with Python',
    slug: 'data-visualization-python',
    description: 'Create stunning visualizations and dashboards using Matplotlib, Seaborn, and Plotly. Learn to tell compelling stories with data.',
    category: 'data-science',
    difficulty: 'intermediate',
    estimatedHours: 20,
    weeklyCommitment: 4,
    durationWeeks: 5,
    prerequisites: ['python-data-analysis'],
    skillTwinImpact: { dataVisualization: 25, python: 10, storytelling: 15 },
    tags: ['visualization', 'matplotlib', 'seaborn', 'plotly', 'dashboards'],
    thumbnailUrl: '/images/courses/data-viz.png',
    isActive: true,
    enrolledCount: 89,
    completionRate: 75,
    createdBy: 'system',
    modules: [
      { week: 1, topic: 'Matplotlib Fundamentals', hours: 4, learningObjectives: ['Line plots', 'Bar charts', 'Customization'], practiceProjects: ['Basic chart creation'] },
      { week: 2, topic: 'Seaborn for Statistical Viz', hours: 4, learningObjectives: ['Distribution plots', 'Categorical plots', 'Heatmaps'], practiceProjects: ['Statistical visualizations'] },
      { week: 3, topic: 'Interactive Plots with Plotly', hours: 4, learningObjectives: ['Interactive charts', 'Plotly Express', 'Animations'], practiceProjects: ['Interactive dashboard'] },
      { week: 4, topic: 'Dashboard Creation', hours: 4, learningObjectives: ['Multi-panel figures', 'Layout design', 'Color theory'], practiceProjects: ['Business dashboard'] },
      { week: 5, topic: 'Data Storytelling', hours: 4, learningObjectives: ['Narrative structure', 'Best practices', 'Presentation tips'], practiceProjects: ['Final presentation project'] }
    ]
  },
  {
    title: 'Statistics for Data Analysis',
    slug: 'statistics-data-analysis',
    description: 'Essential statistics concepts for data analysts including descriptive stats, probability, hypothesis testing, and regression analysis.',
    category: 'data-science',
    difficulty: 'intermediate',
    estimatedHours: 25,
    weeklyCommitment: 5,
    durationWeeks: 5,
    prerequisites: [],
    skillTwinImpact: { statistics: 30, dataAnalysis: 20, criticalThinking: 15 },
    tags: ['statistics', 'probability', 'hypothesis-testing', 'regression', 'data-analysis'],
    thumbnailUrl: '/images/courses/statistics.png',
    isActive: true,
    enrolledCount: 145,
    completionRate: 70,
    createdBy: 'system',
    modules: [
      { week: 1, topic: 'Descriptive Statistics', hours: 5, learningObjectives: ['Mean/median/mode', 'Variance', 'Standard deviation', 'Distributions'], practiceProjects: ['Descriptive analysis exercise'] },
      { week: 2, topic: 'Probability Foundations', hours: 5, learningObjectives: ['Probability rules', 'Conditional probability', 'Bayes theorem'], practiceProjects: ['Probability problems'] },
      { week: 3, topic: 'Hypothesis Testing', hours: 5, learningObjectives: ['Null hypothesis', 't-tests', 'p-values', 'Confidence intervals'], practiceProjects: ['A/B test analysis'] },
      { week: 4, topic: 'Correlation & Regression', hours: 5, learningObjectives: ['Correlation', 'Linear regression', 'R-squared'], practiceProjects: ['Regression analysis project'] },
      { week: 5, topic: 'Real-World Applications', hours: 5, learningObjectives: ['Business metrics', 'Statistical decision making', 'Common pitfalls'], practiceProjects: ['Complete statistical analysis'] }
    ]
  },
  {
    title: 'Excel for Business Analytics',
    slug: 'excel-business-analytics',
    description: 'Master Excel for data analysis including pivot tables, VLOOKUP, advanced formulas, and creating professional business reports.',
    category: 'business',
    difficulty: 'beginner',
    estimatedHours: 15,
    weeklyCommitment: 3,
    durationWeeks: 5,
    prerequisites: [],
    skillTwinImpact: { excel: 25, dataAnalysis: 15, reporting: 15 },
    tags: ['excel', 'pivot-tables', 'vlookup', 'business', 'reporting'],
    thumbnailUrl: '/images/courses/excel.png',
    isActive: true,
    enrolledCount: 312,
    completionRate: 85,
    createdBy: 'system',
    modules: [
      { week: 1, topic: 'Excel Fundamentals', hours: 3, learningObjectives: ['Navigation', 'Basic formulas', 'Formatting'], practiceProjects: ['Basic spreadsheet creation'] },
      { week: 2, topic: 'Formulas & Functions', hours: 3, learningObjectives: ['VLOOKUP', 'INDEX/MATCH', 'IF statements', 'Text functions'], practiceProjects: ['Formula challenges'] },
      { week: 3, topic: 'Pivot Tables', hours: 3, learningObjectives: ['Creating pivots', 'Grouping', 'Calculated fields'], practiceProjects: ['Sales pivot report'] },
      { week: 4, topic: 'Charts & Visualization', hours: 3, learningObjectives: ['Chart types', 'Formatting', 'Dashboard elements'], practiceProjects: ['Visual report creation'] },
      { week: 5, topic: 'Advanced Analytics', hours: 3, learningObjectives: ['What-if analysis', 'Goal seek', 'Data validation'], practiceProjects: ['Business analytics project'] }
    ]
  }
];

async function seedDataAnalystCourses() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check existing courses
    const existingCourses = await Course.find({}, 'slug title');
    console.log(`\n📚 Existing courses: ${existingCourses.length}`);

    let added = 0;
    for (const courseData of dataAnalystCourses) {
      const exists = existingCourses.find(c => c.slug === courseData.slug);
      if (!exists) {
        await Course.create(courseData);
        console.log(`  ✅ Added: ${courseData.title}`);
        added++;
      } else {
        console.log(`  ⏭️  Skipped (exists): ${courseData.title}`);
      }
    }

    console.log(`\n🎉 Done! Added ${added} new courses.`);
    
    // Show all courses now
    const allCourses = await Course.find({}, 'title category tags');
    console.log('\n📊 All courses now:');
    allCourses.forEach(c => console.log(`  - [${c.category}] ${c.title}`));

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

seedDataAnalystCourses();
