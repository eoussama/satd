/**
 * @description
 * Add members to a set, or take them out of it, without changing the set it is given
 *
 * @param set - The set to start from
 * @param members - The members to add or to take out
 * @param present - Whether the members are to be in the set
 * @returns The set with the members in it or out of it, or the same set when that changes nothing
 */
export function withMembers<T>(set: ReadonlySet<T>, members: Iterable<T>, present: boolean): ReadonlySet<T> {
  const next = new Set(set);

  for (const member of members) {
    if (present) {
      next.add(member);
    }
    else {
      next.delete(member);
    }
  }

  return next.size === set.size && [...next].every(member => set.has(member)) ? set : next;
}
