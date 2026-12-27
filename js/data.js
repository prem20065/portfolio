// Everything the site says lives here. Edit this file to update the page and the game together.
export const me = {
  github: 'https://github.com/prem20065',
  email: 'premkumar200605@gmail.com',
  linkedin: 'https://www.linkedin.com/in/prem-kumar-769379219',
};

// at: [x, z] position in the world, r: island radius, kind: which model world.js builds there
export const projects = [
  { id: 'medhub', name: 'MedHub+', kind: 'med', at: [58, 34], r: 9,
    line: 'Tells a hospital who needs a doctor first.',
    text: 'AI patient triage and hospital management, built with my team for the Kanini Hackathon. Patients describe symptoms by typing or speaking in one of six languages, and each gets a risk level and a priority score that orders the live queue.',
    tags: ['React', 'Node.js', 'SQLite', 'Tailwind'], url: 'https://github.com/subash26s/med_link' },
  { id: 'tgr-event-ops', name: 'TGR Event Ops', kind: 'stage', at: [-46, 48], r: 9,
    line: 'Runs an events business from two phones.',
    text: 'One app for the owner and one for the staff of an LED and events company. Together they keep track of events, crew, vehicles, bills, expenses and payments, in English or Tamil.',
    tags: ['JavaScript', 'Supabase', 'Cloudflare Workers'], url: '' },
  { id: 'jarvis', name: 'Jarvis', kind: 'jarvis', at: [16, -62], r: 8,
    line: 'Say “Hey Jarvis” and my PC gets to work.',
    text: 'A voice assistant that lives on my computer. Call its name or hold a hotkey, then ask it to open an app, check the system or answer a question, and it replies out loud. In a noisy room it checks that it really heard its name, so songs and videos don’t set it off.',
    tags: ['Python', 'Whisper', 'Wake word'], url: '' },
  { id: 'sandsentinel', name: 'SandSentinel', kind: 'sand', at: [76, -62], r: 9,
    line: 'Spots river sand mining from space. In progress.',
    text: 'I’m building this now. It uses satellite data to trace sand mining in Tamil Nadu’s riverbeds: optical images by day, and radar that also sees at night and through cloud. It will flag digging outside approved quarries for officials to check. I’m comparing four models, from a random forest to the Prithvi foundation model.',
    tags: ['Python', 'PyTorch', 'Google Earth Engine', 'Sentinel-1 and 2'], url: '' },
  { id: 'rail-radar', name: 'Rail Radar', kind: 'rail', at: [-46, -20], r: 9,
    line: 'A dashboard for train delays that also predicts them.',
    text: 'A Flask API serves delay records and summaries, and a scikit-learn regression model estimates how late a train will run. The front end charts delay reasons and daily trends, with search, filters and CSV export.',
    tags: ['Python', 'Flask', 'scikit-learn', 'Chart.js'], url: 'https://github.com/prem20065/Rail-Radar' },
  { id: 'air-canvas', name: 'Air Canvas', kind: 'canvas', at: [44, -26], r: 8,
    line: 'Draw in mid-air with one finger and a webcam.',
    text: 'Tracks hand landmarks in real time. Raise your index finger to draw, add the middle finger to pick a colour, and choose black to erase. No mouse and no touchscreen.',
    tags: ['Python', 'OpenCV', 'MediaPipe'], url: 'https://github.com/prem20065/air_canvas' },
  { id: 'email-automation', name: 'Email Automation', kind: 'mail', at: [-32, -64], r: 8,
    line: 'Personal review emails, sent in bulk.',
    text: 'Reads employees and their review feedback from a CSV file, fills an HTML template for each person and sends the whole batch over SMTP from one Flask endpoint.',
    tags: ['Python', 'Flask', 'Jinja', 'SMTP'], url: '' },
];

export const places = [
  { id: 'about', name: 'Prem Kumar', kind: 'bust', at: [0, 0], r: 8,
    line: 'You found the driver, ten times life size.',
    text: 'I work across machine learning, data analysis and the web. I design it, code it and get it running.',
    tags: ['Machine learning', 'Data', 'Web'], url: '' },
  { id: 'experience', name: 'Experience', kind: 'office', at: [84, -6], r: 9,
    line: 'Website Developer Intern',
    text: 'Geometriccae Engineering Services (GES), February 2026.',
    tags: ['Web development'], url: '' },
  { id: 'education', name: 'Education', kind: 'college', at: [-88, 4], r: 9,
    line: 'B.Sc., Guru Nanak College',
    text: 'Core computer science: data structures and algorithms, databases and object-oriented programming.',
    tags: ['DSA', 'DBMS', 'OOP'], url: '' },
  { id: 'hackathons', name: 'Hackathons', kind: 'hack', at: [-44, 88], r: 8,
    line: 'Built against the clock.',
    text: 'Placed at the Pragyan Hackathon, NIT Trichy. Organiser of The Cook Lab, a 16-hour AI hackathon at my college. Team leader for Smart India Hackathon 2026. MedHub+ for Kanini, and a health app for HackNext.',
    tags: ['Pragyan', 'The Cook Lab', 'Smart India Hackathon', 'Kanini', 'HackNext'], url: '' },
  { id: 'contact', name: 'Lighthouse', kind: 'light', at: [4, 72], r: 8,
    line: 'Say hello.',
    text: 'Need a website, an app or an AI agent? Tell me what you have in mind.',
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

// Hackathons on the page. To show a prize or rank, add  result: 'First place'  to a line.
export const hackathons = [
  { name: 'Pragyan Hackathon', when: '', role: 'NIT Trichy', result: 'Placed', text: 'Earned a place at the hackathon held during Pragyan, NIT Trichy’s technology festival.' },
  { name: 'The Cook Lab', when: 'August 2026', role: 'Organiser', text: 'I organised this 16-hour overnight AI hackathon at Guru Nanak College, and built its website and team registration.' },
  { name: 'Smart India Hackathon', when: '2026', role: 'Team leader', text: 'My college nominated the team I lead to take part.' },
  { name: 'HackNext', when: '2026', role: 'Team Quantum Coders', text: 'We built an app that tracks health through short voice clips.' },
  { name: 'Kanini Hackathon', when: '2026', role: 'Team project', text: 'We built MedHub+, which sorts a hospital queue by how urgent each patient is.' },
  { name: 'Nightshift Hack', when: 'February 2026', role: 'Website', text: 'I made the site for this 12-hour overnight hackathon at Guru Nanak College.' },
];

// The enquiry form: what people can ask for, and how fast they want to travel.
export const wants = ['Website', 'App', 'AI agent', 'Automation', 'Something else'];
export const paces = [
  { ride: 'rocket', text: 'As soon as possible' }, { ride: 'plane', text: 'This month' }, { ride: 'train', text: 'In a few months' }, { ride: 'boat', text: 'No rush' },
];
