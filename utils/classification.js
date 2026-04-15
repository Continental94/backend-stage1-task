function getAgeGroup(age) {
  if (age === null || age === undefined) return null;

  if (age <= 12) return "child";
  if (age <= 19) return "teenager";
  if (age <= 59) return "adult";
  return "senior";
}

// Extract highest probability country
function getTopCountry(nationalizeData) {
  if (!nationalizeData?.country || nationalizeData.country.length === 0) {
    return null;
  }

  const top = nationalizeData.country.reduce((max, current) =>
    current.probability > max.probability ? current : max
  );

  return {
    country_id: top.country_id,
    country_probability: top.probability,
  };
}

module.exports = {
  getAgeGroup,
  getTopCountry,
};