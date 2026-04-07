const https = require('https');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'graphs');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

function downloadChart(config, filename) {
  const url = 'https://quickchart.io/chart?c=' + encodeURIComponent(JSON.stringify(config)) + '&w=600&h=350&bkg=white';
  const filePath = path.join(outDir, filename);
  
  https.get(url, (res) => {
    const file = fs.createWriteStream(filePath);
    res.pipe(file);
    file.on('finish', () => {
      file.close();
      console.log(`Saved ${filePath}`);
    });
  }).on('error', (err) => {
    console.error(`Error downloading ${filename}: `, err.message);
  });
}

const accuracyChart = {
  type: 'bar',
  data: {
    labels: ['Static MAE', 'Static RMSE', 'Reactive MAE', 'Reactive RMSE'],
    datasets: [
      { label: 'SmartEdgeScheduler', data: [6.32, 7.77, 7.66, 9.63], backgroundColor: 'rgba(54, 162, 235, 0.8)' },
      { label: 'Baseline', data: [8.22, 10.05, 8.17, 10.01], backgroundColor: 'rgba(255, 99, 132, 0.8)' }
    ]
  },
  options: {
    title: { display: true, text: 'Prediction Accuracy (Lower is Better)' },
    plugins: {
      datalabels: { display: true, align: 'end', anchor: 'end', color: '#000', formatter: (value) => value.toFixed(2) }
    }
  }
};

const costChart = {
  type: 'bar',
  data: {
    labels: ['Static Env.', 'Reactive Env.'],
    datasets: [
      { label: 'SmartEdgeScheduler (Main)', data: [151.8, 348.4], backgroundColor: 'rgba(54, 162, 235, 0.8)' },
      { label: 'Baseline', data: [3.6, 3.4], backgroundColor: 'rgba(255, 99, 132, 0.8)' }
    ]
  },
  options: {
    title: { display: true, text: 'Aggressiveness (Intervention Cost)' },
    plugins: {
      datalabels: { display: true, align: 'end', anchor: 'end', color: '#000', formatter: (value) => value.toFixed(1) }
    }
  }
};

downloadChart(accuracyChart, 'accuracy_comparison.png');
downloadChart(costChart, 'cost_comparison.png');
