const axios = require('axios');

const runLocalLLM = async (prompt) => {
  try {
    const res = await axios.post('http://192.168.0.14:11434/api/generate', {
      model: 'phi3:mini',
      prompt,
      stream: false
    });

    return res.data.response.trim();
  } catch (err) {
    console.error('❌ Local LLM error:', err.message);
    return '❌ Local LLM failed';
  }
};

module.exports = { runLocalLLM };