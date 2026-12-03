export interface DummyAccountPreset {
  id: string;
  email: string;
  full_name: string;
  roleLabel: string;
}

export const DUMMY_PRESET_ACCOUNTS: DummyAccountPreset[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    email: "jonath.host@gmail.com",
    full_name: "Jonath (Host)",
    roleLabel: "Host of Demo Group",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    email: "alice.santa@gmail.com",
    full_name: "Alice",
    roleLabel: "Demo Member",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    email: "bob.santa@gmail.com",
    full_name: "Bob",
    roleLabel: "Demo Member",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    email: "charlie.santa@gmail.com",
    full_name: "Charlie",
    roleLabel: "Demo Member",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    email: "diana.santa@gmail.com",
    full_name: "Diana",
    roleLabel: "Demo Member",
  },
];
