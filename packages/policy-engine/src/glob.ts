const MAX_PATTERN_LENGTH = 256;
const MAX_INPUT_LENGTH = 4096;
const MAX_PATTERN_SEGMENTS = 64;
const MAX_INPUT_SEGMENTS = 128;

function splitSegments(
  value: unknown,
  maxLength: number,
  maxSegments: number,
): string[] | undefined {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength ||
    value.includes("\\")
  ) {
    return undefined;
  }

  for (const character of value) {
    const code = character.charCodeAt(0);

    if (code < 32 || code === 127) {
      return undefined;
    }
  }

  const segments = value.split("/");

  if (
    segments.length > maxSegments ||
    segments.some(
      (segment) => segment === "" || segment === "." || segment === "..",
    )
  ) {
    return undefined;
  }

  return segments;
}

function parsePattern(pattern: unknown): string[] | undefined {
  const segments = splitSegments(
    pattern,
    MAX_PATTERN_LENGTH,
    MAX_PATTERN_SEGMENTS,
  );

  if (!segments) {
    return undefined;
  }

  for (const segment of segments) {
    if (["?", "[", "]", "{", "}"].some((char) => segment.includes(char))) {
      return undefined;
    }

    if (segment.includes("**") && segment !== "**") {
      return undefined;
    }
  }

  return segments;
}

export function isValidGlobPattern(pattern: unknown): boolean {
  return parsePattern(pattern) !== undefined;
}

export function isValidGlobInput(value: unknown): boolean {
  return (
    splitSegments(value, MAX_INPUT_LENGTH, MAX_INPUT_SEGMENTS) !== undefined
  );
}

function matchSegment(actual: string, pattern: string): boolean {
  let actualIndex = 0;
  let patternIndex = 0;
  let starIndex = -1;
  let retryIndex = 0;

  while (actualIndex < actual.length) {
    if (pattern[patternIndex] === "*") {
      starIndex = patternIndex;
      retryIndex = actualIndex;
      patternIndex++;
    } else if (pattern[patternIndex] === actual[actualIndex]) {
      actualIndex++;
      patternIndex++;
    } else if (starIndex !== -1) {
      patternIndex = starIndex + 1;
      retryIndex++;
      actualIndex = retryIndex;
    } else {
      return false;
    }
  }

  while (pattern[patternIndex] === "*") {
    patternIndex++;
  }

  return patternIndex === pattern.length;
}

export function matchesGlob(actual: unknown, pattern: unknown): boolean {
  const actualSegments = splitSegments(
    actual,
    MAX_INPUT_LENGTH,
    MAX_INPUT_SEGMENTS,
  );

  const patternSegments = parsePattern(pattern);

  if (!actualSegments || !patternSegments) {
    return false;
  }

  let reachable = new Set<number>([0]);

  for (const segment of patternSegments) {
    const next = new Set<number>();

    if (segment === "**") {
      for (const index of reachable) {
        for (let i = index; i <= actualSegments.length; i++) {
          next.add(i);
        }
      }
    } else {
      for (const index of reachable) {
        const actualSegment = actualSegments[index];

        if (
          actualSegment !== undefined &&
          matchSegment(actualSegment, segment)
        ) {
          next.add(index + 1);
        }
      }
    }

    if (next.size === 0) {
      return false;
    }

    reachable = next;
  }

  return reachable.has(actualSegments.length);
}
