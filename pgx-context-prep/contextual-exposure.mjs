// Synthetic IV linear PK teaching model; no clinical measurements.
export function contextualExposure({fm,g,iMin,iMax}) {
  if (![fm,g,iMin,iMax].every(Number.isFinite) || fm<0 || fm>1 || g<0 || iMin<0 || iMax>1 || iMin>iMax) throw new RangeError("Invalid scenario");
  const baseline=1-fm+fm*g;
  const lowCL=1-fm+fm*g*iMin, highCL=1-fm+fm*g*iMax;
  if (baseline<=0) return {status:"undefined-baseline"};
  if (highCL<=0) return {status:"no-finite-exposure"};
  if (lowCL<=0) return {status:"unbounded",min:baseline/highCL};
  return {status:"conditional",min:baseline/highCL,max:baseline/lowCL};
}
