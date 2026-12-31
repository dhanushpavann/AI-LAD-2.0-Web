[AI LAD 2.0](../README.md) / Investigation

# Two failures, one account, a wider burst

An analyst sees a login burst on a failed password event. The incident lists only two alerts, even though the burst evidence mentions at least five failures. Both observations can be correct. They describe different groups of events.

![Seven-step walkthrough of the OpenSSH guest demo](../demo/walkthrough.gif)

[Read the still frames](../screenshots/README.md) · [Try the live application](https://ai-lad-production.up.railway.app/)

## 1. Start with a controlled sample

Choose **Try demo data**. The three samples each contain 2,000 historical events from [Loghub](sources.md#loghub). Windows covers system servicing. Apache records server errors. OpenSSH shows sign-in activity.

Select **Authentication**, **Advanced ML** and **Live replay**. A rate of 250 logs per second takes roughly eight seconds once scoring finishes. The browser can pause between batches. The chart uses the event timestamps even if the entire import finishes in seconds.

OpenSSH omits the year. AI LAD uses 2000 as a display placeholder. The wall clock on an analyst's computer can also differ from the source time. Compare the elapsed time between events.

## 2. Inspect what the alert says

In **Alerts → Incidents**, find the latest group for `account17`. The recorded run used incident #1861. IDs can change across workspaces. Open the second failure in chronological order.

![A masked login failure with a behavioral explanation](../screenshots/case-event.png)

The raw message describes a failed password for an invalid account. The behavioral explanation counts at least five failed sign-ins from the same IP in 60 seconds. That count can include attempts against other accounts.

The source address `192.0.2.20` is a documentation alias. The demo preserves an approximate country where one was available before masking. A location on the globe cannot identify a person.

## 3. Reconstruct the sequence

| Relative time | Observation | Interpretation |
| --- | --- | --- |
| Start | The account receives a failed password attempt. | A single failure has several possible explanations. |
| +57 seconds | Another failed password appears for the same account and source. | The incident links the two failures. |
| At the later event | The IP-level burst threshold also fires. | Look for activity against additional accounts from the same source. |

The incident groups alerts by account when one is available. The burst check counts failures by IP. An account can have two linked alerts while the IP is active across several accounts.

![A case note with a priority and two linked events](../screenshots/case-note.png)

## 4. Decide what to do next

Search the original events for subsequent successful authentication, check whether the account exists and compare the source with expected activity. A rejected password alone cannot establish that the account was compromised.

In the example, the analyst assigns a priority and records the next check. A true or false positive review applies to one alert. Resolving the incident updates the group. Export the investigation before signing out of the guest workspace.

## 5. Repeat with a different question

Use **Instant analysis** for the same file and compare the total alert count. The two playback options produced matching counts on all three samples in local testing. A new import consumes storage. A guest can fit two full samples plus a 1,000-event preview, subject to the byte limit.

[Next · Architecture](architecture.md)
