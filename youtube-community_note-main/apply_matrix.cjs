const fs = require('fs');

const config = {
    "S1.2": { label: true, creator: false, flag: false, c2pa: false },
    "P2": { label: false, creator: true, flag: false, c2pa: false },
    "P3": { label: false, creator: false, flag: true, c2pa: false },
    "S7.2": { label: false, creator: false, flag: false, c2pa: true },
    "P5": { label: true, creator: true, flag: false, c2pa: false },
    "S1.1": { label: true, creator: false, flag: true, c2pa: false },
    "P7": { label: true, creator: false, flag: false, c2pa: true },
    "P8": { label: false, creator: true, flag: true, c2pa: false },
    "S4.1": { label: false, creator: true, flag: false, c2pa: true },
    "S7.1": { label: false, creator: false, flag: true, c2pa: true },
    "P11": { label: true, creator: true, flag: true, c2pa: true },
    "P12": { label: false, creator: false, flag: false, c2pa: false },
    "P13": { label: true, creator: false, flag: false, c2pa: false },
    "S5.2": { label: false, creator: true, flag: false, c2pa: false },
    "S5.4": { label: false, creator: false, flag: true, c2pa: false },
    "S7.4": { label: false, creator: false, flag: false, c2pa: true },
    "P17": { label: true, creator: true, flag: false, c2pa: false },
    "P18": { label: true, creator: false, flag: true, c2pa: false },
    "P19": { label: true, creator: false, flag: false, c2pa: true },
    "P20": { label: false, creator: true, flag: true, c2pa: false },
    "P21": { label: false, creator: true, flag: false, c2pa: true },
    "S7.3": { label: false, creator: false, flag: true, c2pa: true },
    "P23": { label: true, creator: true, flag: true, c2pa: true },
    "P24": { label: false, creator: false, flag: false, c2pa: false },
};

const genericNote = {
    title: "Community Note: AI-Generated Content",
    consensus: {
      label: "AI-Generated Fake",
      text: "The community has determined that this video contains AI-generated elements or is entirely synthetic. Visual anomalies and contextual inconsistencies indicate it is not authentic footage.",
      previewText: "The community has determined that this video contains AI-generated elements or is entirely synthetic...",
      useful: 245,
      notUseful: 12
    },
    risks: [
      { label: "Deepfake", level: "High" },
      { label: "Misleading Context", level: "Medium" }
    ],
    riskSummary: "This video uses synthetic media generation tools to simulate events or persons.",
    viewerResponse: "Viewers have noted visual anomalies typical of AI generation, such as rendering errors and physics inconsistencies.",
    references: ["Verified by community analysis and visual forensics."],
    safety: {
      category: "Misinformation",
      hoverText: "AI-Generated Media",
      score: 85,
      ratingCode: "TV-MA",
      ratingDesc: "Contains deceptive synthetic media."
    }
};

let txt = fs.readFileSync('src/data/mockData.js', 'utf8');

// 1. Parse and update VIDEO_DB
const dbRegex = /export const VIDEO_DB = \[([\s\S]*?)\];/;
const dbMatch = txt.match(dbRegex);
if (dbMatch) {
    let dbStr = '[' + dbMatch[1] + ']';
    let db = eval(dbStr);
    
    db = db.map(v => {
        if (config[v.id]) {
            v.isaigenarated = config[v.id].label;
            v.hasCreatorDisclosure = config[v.id].creator;
        }
        return v;
    });
    
    // Format back to JS string
    const newDbStr = 'export const VIDEO_DB = [\n' + db.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n];';
    txt = txt.replace(dbRegex, newDbStr);
}

// 2. Parse and update NOTE_DATABASE
const noteRegex = /export const NOTE_DATABASE = (\{[\s\S]*?\n\});\n/;
const noteMatch = txt.match(noteRegex);
if (noteMatch) {
    let noteStr = noteMatch[1];
    let notes = eval('(' + noteStr + ')');
    
    Object.keys(config).forEach(id => {
        const needsFlag = config[id].flag;
        if (needsFlag) {
            if (!notes[id]) {
                notes[id] = genericNote; // Add generic note if missing
            }
        } else {
            if (notes[id]) {
                delete notes[id]; // Remove note if it exists but shouldn't
            }
        }
    });
    
    const newNoteStr = 'export const NOTE_DATABASE = ' + JSON.stringify(notes, null, 2) + ';\n';
    txt = txt.replace(noteRegex, newNoteStr);
}

fs.writeFileSync('src/data/mockData.js', txt);
console.log('Database matrix applied successfully.');
