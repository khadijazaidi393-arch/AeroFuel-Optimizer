const express = require('express');
const router = express.Router();
const supabase = require('../db');

const MAX_RUNS = 20;

router.post('/', async (req, res) => {
  try {
    const {
      aircraft, aircraftLabel, departure, destination,
      distance, totalFuel, cost, score,
      windFactor, weightFactor, altFactor,
      altitude, weight, headwind, fuelPrice
    } = req.body;

    if (!aircraft || !distance || totalFuel == null) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data, error } = await supabase
      .from('runs')
      .insert([{
        aircraft, aircraft_label: aircraftLabel,
        departure, destination,
        distance, total_fuel: totalFuel, cost,
        score, wind_factor: windFactor,
        weight_factor: weightFactor, alt_factor: altFactor,
        altitude, weight, headwind, fuel_price: fuelPrice
      }])
      .select()
      .single();

    if (error) throw error;

    // Trim oldest runs if over limit
    const { data: allRuns } = await supabase
      .from('runs')
      .select('id')
      .order('created_at', { ascending: true });

    if (allRuns && allRuns.length > MAX_RUNS) {
      const toDelete = allRuns.slice(0, allRuns.length - MAX_RUNS).map(r => r.id);
      await supabase.from('runs').delete().in('id', toDelete);
      console.log(`[runs] Trimmed ${toDelete.length} old runs, kept ${MAX_RUNS}`);
    }

    res.status(201).json(data);
  } catch (err) {
    console.error('Error saving run:', err);
    res.status(500).json({ error: 'Failed to save run' });
  }
});

router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const { data, error } = await supabase
      .from('runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error('Error fetching runs:', err);
    res.status(500).json({ error: 'Failed to fetch runs' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const { data: runs, error } = await supabase
      .from('runs')
      .select('score, total_fuel, aircraft');

    if (error) throw error;

    const totalRuns = runs.length;
    const avgScore = totalRuns
      ? (runs.reduce((s, r) => s + (r.score || 0), 0) / totalRuns).toFixed(1)
      : null;
    const totalFuel = runs.reduce((s, r) => s + (r.total_fuel || 0), 0);
    const bestScore = totalRuns
      ? Math.max(...runs.map(r => r.score || 0)).toFixed(1)
      : null;

    const byAircraft = {};
    runs.forEach(r => {
      if (!byAircraft[r.aircraft]) byAircraft[r.aircraft] = [];
      byAircraft[r.aircraft].push(r.score || 0);
    });
    const avgScores = {};
    Object.entries(byAircraft).forEach(([type, scores]) => {
      avgScores[type] = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
    });

    res.json({
      totalRuns,
      avgScore: avgScore ? parseFloat(avgScore) : null,
      totalFuel,
      bestScore: bestScore ? parseFloat(bestScore) : null,
      avgScoresByAircraft: avgScores
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('runs')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting run:', err);
    res.status(500).json({ error: 'Failed to delete run' });
  }
});

module.exports = router;
