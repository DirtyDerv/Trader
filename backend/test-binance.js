<<<<<<< HEAD
const { fetchBinanceData } = require('./services/binance');

fetchBinanceData('BTCUSDT', '1m', 100).then(data => {
  console.log('Candles:', data.length);
  console.log('Sample:', data[0]);
}).catch(err => {
  console.error('Error:', err.message);
=======
const { fetchBinanceData } = require('./services/binance');

fetchBinanceData('BTCUSDT', '1m', 100).then(data => {
  console.log('Candles:', data.length);
  console.log('Sample:', data[0]);
}).catch(err => {
  console.error('Error:', err.message);
>>>>>>> 2e924de90e3fbd26633bb9d1c25e7477b9ab36e6
});