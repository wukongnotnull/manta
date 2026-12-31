import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

export const PAIR_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['pair'],
    summary:
      'Pair a phone or another Manta with the Manta already running here, without restarting it',
    usage:
      'manta pair [--mobile [--relay]] [--address <host>] [--grant-desktop-control] [--rotate] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'mobile',
      'relay',
      'address',
      'grant-desktop-control',
      'rotate'
    ],
    notes: [
      'Asks the Manta running for this profile (desktop app, `manta serve`, or its service) for a pairing offer. Nothing restarts and existing clients stay connected.',
      'Without --mobile it prints an access link for another Manta (Settings → Remote Manta Servers → Add Server). --mobile prints a QR code and link for Manta Mobile.',
      '--address is the host or IP the client should dial, such as a Tailscale address. Without it Manta picks this machine’s default LAN address.',
      'The first network pairing makes a loopback-only Manta listen on every interface, as pairing from the desktop app does. A Manta started on a fixed address (`manta serve --bind`, or an SSH-managed server) keeps it; on loopback, phones pair only through --relay or an --address that forwards to it.',
      'Mobile pairing is LAN-only (same network or tailnet) unless --relay is given; Relay needs this host’s Manta signed in (`manta auth login`).',
      'An unused offer is reused until --rotate replaces it. After Manta restarts it can’t be printed again, so a new one is made and the earlier link keeps working until --rotate. Clients that already paired keep their access.',
      'Use `manta pair devices` to find the device ID and `manta pair revoke <id>` to remove access.',
      "--grant-desktop-control lets Manta drive this machine's desktop (manta computer) for the paired Manta. Off, Manta won't do it for the client; anything with a terminal here can. It applies only to an access link, not to a phone.",
      'Paired clients and phones can’t create offers through Manta, but anything with a terminal here can. Revoking a paired client also revokes links made from terminals it opened.'
    ],
    examples: [
      'manta pair --mobile',
      'manta pair --mobile --address 100.64.1.20',
      'manta pair --address 100.64.1.20',
      'manta pair --mobile --rotate --json'
    ]
  },
  {
    path: ['pair', 'mobile'],
    summary: 'Open Settings → Mobile in Manta desktop to show a phone pairing QR code on screen',
    usage: 'manta pair mobile [target-host] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'target-host'],
    positionalArgs: ['target-host'],
    notes: [
      'Asks the running Manta desktop app to open Settings → Mobile with the chosen host selected and show the QR code on screen.',
      'Pass a saved remote server name or ID as [target-host], or omit it to pair this computer.',
      'Never prints or returns pairing codes, tokens, or QR payloads.'
    ],
    examples: ['manta pair mobile', 'manta pair mobile my-server']
  },
  {
    path: ['pair', 'devices'],
    summary: 'List paired devices and access links on this Manta server',
    usage: 'manta pair devices [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Run as the user running Manta on the server. A paired connection cannot manage access.'
    ]
  },
  {
    path: ['pair', 'revoke'],
    summary: 'Revoke access for a device or access link by ID',
    usage: 'manta pair revoke <id> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'device-id'],
    positionalArgs: ['device-id'],
    destructive: true,
    notes: [
      'Run as the user running Manta on the server. Use an ID from `manta pair devices`.',
      'Revocation immediately disconnects the device and revokes any links it created.'
    ]
  }
]
