// Everything the site says lives here. Edit this file to update the page and the game together.
export const me = {
  github: 'https://github.com/prem20065',
  email: 'premkumar200605@gmail.com',
  linkedin: 'https://www.linkedin.com/in/prem-kumar-769379219',
};

// at: [x, z] position in the sea, r: island radius, kind: which model world.js builds there
export const projects = [
  { id: 'rail-radar', name: 'Rail Radar', kind: 'rail', at: [-46, -20], r: 9,
    line: 'A dashboard for train delays that also predicts them.',
    text: 'A Flask API serves delay records and summaries, and a scikit-learn regression model estimates how late a train will run. The front end charts delay reasons and daily trends, with search, filters and CSV export.',
    tags: ['Python', 'Flask', 'scikit-learn', 'Chart.js'], url: 'https://github.com/prem20065/Rail-Radar' },
  { id: 'air-canvas', name: 'Air Canvas', kind: 'canvas', at: [44, -26], r: 8,
    line: 'Draw in mid-air with one finger and a webcam.',
    text: 'Tracks hand landmarks in real time. Raise your index finger to draw, add the middle finger to pick a colour, and choose black to erase. No mouse and no touchscreen.',
    tags: ['Python', 'OpenCV', 'MediaPipe'], url: 'https://github.com/prem20065/air_canvas' },
  { id: 'gravityhub', name: 'GravityHub', kind: 'gravity', at: [-58, 38], r: 8,
    line: 'One place for a student’s tasks, notes and focus time.',
    text: 'A full-stack productivity app with a task manager, a Pomodoro timer that logs sessions, auto-saving notes and progress charts. React in front, Flask behind, Firebase for sign-in and storage.',
    tags: ['React', 'Flask', 'Firebase', 'Framer Motion'], url: 'https://github.com/prem20065/GravityHub' },
  { id: 'recipe-recommender', name: 'Recipe Recommender', kind: 'recipe', at: [58, 34], r: 8,
    line: 'Tell it what’s in the kitchen and it finds dinner.',
    text: 'Matches your ingredients to recipes using semantic search, so close matches count as well as exact ones. Dishes you can cook right now are ranked first.',
    tags: ['Python', 'Flask', 'NLP', 'FAISS'], url: 'https://github.com/prem20065/Recipe-Recommender' },
  { id: 'ipl-time-series', name: 'IPL Time Series', kind: 'cricket', at: [16, -66], r: 9,
    line: 'IPL cricket seasons, read as a signal.',
    text: 'A notebook that cleans the IPL dataset, totals runs by season, splits the series into trend and seasonality, and forecasts ahead with an ARIMA model.',
    tags: ['Python', 'Pandas', 'ARIMA', 'Colab'], url: 'https://github.com/prem20065/Time-Series-Analysis-of-IPL-Dataset-Using-Google-Colab-Kaggle-' },
  { id: 'email-automation', name: 'Email Automation', kind: 'mail', at: [-32, -64], r: 8,
    line: 'Personal review emails, sent in bulk.',
    text: 'Reads employees and their review feedback from a CSV file, fills an HTML template for each person and sends the whole batch over SMTP from one Flask endpoint.',
    tags: ['Python', 'Flask', 'Jinja', 'SMTP'], url: '' },
];

export const places = [
  { id: 'about', name: 'Prem Kumar', kind: 'bust', at: [0, 0], r: 8,
    line: 'You found the captain.',
    text: 'I work across machine learning, data analysis and the web. This figure is a real 3D scan, rebuilt from a single photo with Meta’s MapAnything model.',
    tags: ['Machine learning', 'Data', 'Web'], url: '' },
  { id: 'experience', name: 'Experience', kind: 'office', at: [84, -6], r: 9,
    line: 'Website Developer Intern',
    text: 'Geometriccae Engineering Services (GES), February 2026.',
    tags: ['Web development'], url: '' },
  { id: 'education', name: 'Education', kind: 'college', at: [-88, 4], r: 9,
    line: 'B.Sc., Guru Nanak College',
    text: 'Core computer science: data structures and algorithms, databases and object-oriented programming.',
    tags: ['DSA', 'DBMS', 'OOP'], url: '' },
  { id: 'contact', name: 'Lighthouse', kind: 'light', at: [4, 72], r: 8,
    line: 'Say hello.',
    text: 'I’m looking for an artificial intelligence internship. Email me or find me on LinkedIn.',
    tags: [], url: `mailto:${me.email}`, urlText: me.email, more: [['LinkedIn', me.linkedin], ['GitHub', me.github]] },
];

export const skills = [
  { name: 'Machine learning', at: [-22, 22], list: ['Predictive modeling', 'NLP', 'Statistical modeling', 'Data analytics'] },
  { name: 'Languages', at: [24, 16], list: ['Python', 'SQL', 'JavaScript', 'C++', 'R'] },
  { name: 'Data libraries', at: [30, -48], list: ['Pandas', 'NumPy', 'Scikit-learn', 'Matplotlib', 'Seaborn', 'Jupyter'] },
  { name: 'Web', at: [66, 10], list: ['React', 'Flask', 'HTML and CSS', 'REST APIs'] },
  { name: 'Databases', at: [-66, -34], list: ['MySQL', 'MongoDB'] },
  { name: 'Computer science', at: [-74, 22], list: ['Data structures', 'Algorithms', 'DBMS', 'OOP'] },
  { name: 'Tools', at: [30, 56], list: ['Git', 'GitHub', 'VS Code'] },
];
