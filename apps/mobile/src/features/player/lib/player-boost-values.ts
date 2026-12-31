// Player level range: 0-200%. The device APIs stop at 100%, so the range
// above 100% is the boost range for both volume and brightness.
export const MAX_BOOST_PERCENT = 200;

export const BOOST_START_PERCENT = 100;

// Both platforms scale the picture light above 100%: Android with the view
// brightness filter and iOS with a Core Image video filter. Black stays black,
// so dark scenes do not wash out.
export const BRIGHTNESS_BOOST_MAX_GAIN = 2;

export const clampBoostPercent = (value: number) =>
  Math.max(0, Math.min(MAX_BOOST_PERCENT, value));

export const isBoostPercent = (percent: number) =>
  percent > BOOST_START_PERCENT;

// Video gain: 1 below 100%, then 1-2 in the boost range.
export const volumeGainForPercent = (percent: number) =>
  Math.max(1, clampBoostPercent(percent) / 100);

// Brightness gain: 1 up to 100%, then 1-2 in the boost range.
export const brightnessGainForPercent = (percent: number) => {
  const boost = Math.max(0, clampBoostPercent(percent) - BOOST_START_PERCENT);
  const fraction = boost / (MAX_BOOST_PERCENT - BOOST_START_PERCENT);
  return 1 + fraction * (BRIGHTNESS_BOOST_MAX_GAIN - 1);
};
