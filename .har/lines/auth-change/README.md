# Authentication change


A HAR **factory line**: an ordered program of stations plus a cumulative gate.

A line is not a verification plugin. Installing it registers stages but never
adds them to `verificationStages` — default `har env verify --full` stays
exactly as fast as it was. Line gate stages run on demand:

```bash
har line gate implement --line auth-change
```

If a check should gate *every* verify, it belongs in a verification plugin
(`har plugin create` / `har env add-plugin`), not here.

## Layout

```text
auth-change/
├── line.manifest.json   # kind: line — what `har line add` applies
├── line.json            # the program: stations, gate, handoff
├── stages/auth-change-gate.sh   # extra gate stage — registered, NOT on verify
└── README.md
```

## Stations

1. `implement`
2. `auth-gate`

## The ratchet

`gate.stages[].fromStation` tags a stage as required at that station **and
every later one**. Adding a station must never drop an earlier station's
stages — that is what `gate.cumulative: true` means, and it is contract.

## Install channels

```bash
har line add auth-change                        # this repo (.har/lines/auth-change)
har line add ./auth-change                      # local path
har line add github:acme/auth-change            # git
har line add @acme/auth-change                  # npm
```

Publishing needs no format change: add a `package.json` and push.
