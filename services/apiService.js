const axios = require("axios");

// Genderize API
async function getGender(name) {
  const res = await axios.get(`https://api.genderize.io?name=${name}`);
  return res.data;
}

// Agify API
async function getAge(name) {
  const res = await axios.get(`https://api.agify.io?name=${name}`);
  return res.data;
}

// Nationalize API
async function getCountry(name) {
  const res = await axios.get(`https://api.nationalize.io?name=${name}`);
  return res.data;
}

module.exports = {
  getGender,
  getAge,
  getCountry,
};