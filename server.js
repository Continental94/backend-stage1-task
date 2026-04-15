const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");

const { getAgeGroup, getTopCountry } = require("./utils/classification");
const { getGender, getAge, getCountry } = require("./services/apiService");
const db = require("./database/db");

const app = express();

app.use(cors());
app.use(express.json());

// ROOT
app.get("/", (req, res) => {
  res.json({ message: "Backend is working 🚀" });
});

// CREATE PROFILE
app.post("/api/profiles", async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        status: "error",
        message: "Missing or empty name",
      });
    }

    // 🔥 CHECK DUPLICATE FROM DATABASE
    db.get(
      "SELECT * FROM profiles WHERE LOWER(name) = LOWER(?)",
      [name],
      async (err, existing) => {
        if (err) {
          return res.status(500).json({
            status: "error",
            message: err.message,
          });
        }

        if (existing) {
          return res.status(200).json({
            status: "success",
            message: "Profile already exists",
            data: existing,
          });
        }

        // CALL APIs
        const genderData = await getGender(name);
        const ageData = await getAge(name);
        const countryData = await getCountry(name);

        // VALIDATIONS
        if (!genderData.gender || genderData.count === 0) {
          return res.status(502).json({
            status: "error",
            message: "Genderize returned an invalid response",
          });
        }

        if (!ageData.age) {
          return res.status(502).json({
            status: "error",
            message: "Agify returned an invalid response",
          });
        }

        if (!countryData.country || countryData.country.length === 0) {
          return res.status(502).json({
            status: "error",
            message: "Nationalize returned an invalid response",
          });
        }

        // PROCESS DATA
        const age_group = getAgeGroup(ageData.age);
        const topCountry = getTopCountry(countryData);

        const newProfile = {
          id: uuidv4(),
          name,
          gender: genderData.gender,
          gender_probability: genderData.probability,
          sample_size: genderData.count,
          age: ageData.age,
          age_group,
          country_id: topCountry.country_id,
          country_probability: topCountry.country_probability,
          created_at: new Date().toISOString(),
        };

        // SAVE TO DATABASE
        db.run(
          `INSERT INTO profiles 
          (id, name, gender, gender_probability, sample_size, age, age_group, country_id, country_probability, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newProfile.id,
            newProfile.name,
            newProfile.gender,
            newProfile.gender_probability,
            newProfile.sample_size,
            newProfile.age,
            newProfile.age_group,
            newProfile.country_id,
            newProfile.country_probability,
            newProfile.created_at,
          ],
          function (err) {
            if (err) {
              return res.status(500).json({
                status: "error",
                message: err.message,
              });
            }

            return res.status(201).json({
              status: "success",
              data: newProfile,
            });
          }
        );
      }
    );
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
});

// GET ALL PROFILES (WITH FILTERS)
app.get("/test-api/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const gender = await getGender(name);
    const age = await getAge(name);
    const country = await getCountry(name);

    res.json({ name, gender, age, country });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


app.get("/api/profiles", (req, res) => {
  const { gender, country_id, age_group } = req.query;

  let query = "SELECT * FROM profiles WHERE 1=1";
  const params = [];

  if (gender) {
    query += " AND LOWER(gender) = LOWER(?)";
    params.push(gender);
  }

  if (country_id) {
    query += " AND LOWER(country_id) = LOWER(?)";
    params.push(country_id);
  }

  if (age_group) {
    query += " AND LOWER(age_group) = LOWER(?)";
    params.push(age_group);
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({
        status: "error",
        message: err.message,
      });
    }

    res.status(200).json({
      status: "success",
      count: rows.length,
      data: rows,
    });
  });
});

// GET SINGLE PROFILE
app.get("/api/profiles/:id", (req, res) => {
  const { id } = req.params;

  db.get("SELECT * FROM profiles WHERE id = ?", [id], (err, row) => {
    if (err) {
      return res.status(500).json({
        status: "error",
        message: err.message,
      });
    }

    if (!row) {
      return res.status(404).json({
        status: "error",
        message: "Profile not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: row,
    });
  });
});

// DELETE PROFILE
app.delete("/api/profiles/:id", (req, res) => {
  const { id } = req.params;

  db.run("DELETE FROM profiles WHERE id = ?", [id], function (err) {
    if (err) {
      return res.status(500).json({
        status: "error",
        message: err.message,
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        status: "error",
        message: "Profile not found",
      });
    }

    return res.status(204).send();
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});