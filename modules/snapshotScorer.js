function scoreSnapshot(snapshot) {
  const { rsi, sentiment, price_open, price_close, symbol } = snapshot;

  const priceDelta = Math.abs(price_close - price_open);
  const volatilityScore = priceDelta > 50 ? 20 : 0;

  let rsiScore = 0;
  if (rsi < 30 || rsi > 70) rsiScore = 30;
  else if (rsi < 40 || rsi > 60) rsiScore = 15;

  const sentimentScore = Math.abs(sentiment) > 0.5 ? 50 : Math.abs(sentiment) > 0.2 ? 25 : 0;

  const totalScore = rsiScore + sentimentScore + volatilityScore;

  return {
    score: totalScore,
    label: totalScore >= 70 ? '✅ High' : totalScore >= 40 ? '⚠️ Medium' : '❌ Low'
  };
}

module.exports = { scoreSnapshot };