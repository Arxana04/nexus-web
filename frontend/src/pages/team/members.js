// Temporary portraits from https://randomuser.me/photos
export const groups = [
  [
    "Executive Committee",
    [
      ["Aaroh Sinha", "President", "men-32"],
      ["Vedant Mohan Sharma", "Vice President", "men-52"],
      ["Renesh Balaji Lachireddy", "Technical Secretary", "men-11"],
      ["Maulik Sharma", "General Secretary", "men-22"],
      ["Eeshaan Singh", "Managing Director", "men-36"],
      ["Shrikar Chennamsetty", "Events Director", "men-46"],
      ["Sahanaa Vashishth", "Community Director", "women-44"],
      ["Saket Sharma", "Creative Director", "men-75"],
      ["Rahul Kumawat", "Treasurer", "men-86"],
    ],
  ],
  [
    "Core Committee",
    [
      ["Aaishmeen", "Deputy Secretary", "women-68"],
      ["Aarshee Aarya", "Head of Operation", "women-47"],
      ["Sachjyot Kour", "Creative Head", "women-25"],
      ["Tejas Narula", "TechOps Lead", "men-64"],
      ["Kavyansh", "Finance Head", "men-15"],
    ],
  ],
];

export const members = groups.flatMap(([, entries]) => entries);
export const stockPhoto = (photo) =>
  import.meta.env.BASE_URL + "team/" + photo + ".jpg";

export function teamRows(rows) {
  const extra = [...rows];
  const fixed = members.map(([name, role, photo]) => {
    const index = extra.findIndex((row) => row.text.trim() === name);
    const row =
      index < 0
        ? { key: name, text: name, photo: null }
        : extra.splice(index, 1)[0];
    return { ...row, role, placeholder: stockPhoto(photo) };
  });
  return [...fixed, ...extra];
}
