const DEFAULT_SETTINGS = {
  workDays: [1, 2, 3, 4, 5], // Mon-Fri (0=Sun)
  workStartHour: 9,
  workEndHour: 17,
};

let settings = { ...DEFAULT_SETTINGS };

function getSettings() {
  return settings;
}

function updateSettings(next) {
  settings = {
    ...settings,
    ...next,
  };
  return settings;
}

module.exports = { getSettings, updateSettings, DEFAULT_SETTINGS };

