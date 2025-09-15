function scoreInsight(text) {
  const clarity = /bullet points|clearly|summary|concise/.test(text) ? 8 : 5;
  const relevance = /(RSI|sentiment|profit|trade executed)/i.test(text) ? 8 : 5;
  const tactical = /(suggest|recommend|adjust|strategy|filter)/i.test(text) ? 8 : 5;

  const total = clarity + relevance + tactical;

  return {
    clarity,
    relevance,
    tactical,
    total,
    label: total >= 24 ? '✅ High' : total >= 16 ? '⚠️ Medium' : '❌ Low'
  };
}

module.exports = { scoreInsight };