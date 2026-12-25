import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outPath = path.join(rootDir, "watchface-wff", "res", "raw", "watchface.xml");
fs.mkdirSync(path.dirname(outPath), { recursive: true });

function interpHex(stops, t) {
  const u = Math.max(0, Math.min(1, t));
  const a = u < 0.5 ? stops[0] : stops[1];
  const b = u < 0.5 ? stops[1] : stops[2];
  const f = u < 0.5 ? u * 2 : (u - 0.5) * 2;
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `#FF${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bl.toString(16).padStart(2, "0")}`.toUpperCase();
}

const THEMES = {
  midnight: {
    dial: "dial_midnight",
    digital: "#FF00D9FF",
    powerNum: "#FF00D9FF",
    dayText: "#FFCEDBF0",
    dateText: "#FF070B17",
    secondHand: "hand_second_magenta",
    hub: "hub_cyan",
    tickColor: (t) => interpHex([[0, 217, 255], [59, 130, 246], [255, 42, 133]], t),
  },
  cyan: {
    dial: "dial_cyan",
    digital: "#FF00D9FF",
    powerNum: "#FF00D9FF",
    dayText: "#FFCEDBF0",
    dateText: "#FF070B17",
    secondHand: "hand_second_cyan",
    hub: "hub_cyan",
    tickColor: () => "#FF00D9FF",
  },
  spectrum: {
    dial: "dial_spectrum",
    digital: "#FF00D9FF",
    powerNum: "#FF00D9FF",
    dayText: "#FFEEF4FF",
    dateText: "#FFFFFFFF",
    secondHand: "hand_second_magenta",
    hub: "hub_magenta",
    tickColor: (t) => interpHex([[0, 217, 255], [59, 130, 246], [255, 42, 133]], t),
  },
  chiefs_red_white: {
    dial: "dial_chiefs_red_white",
    digital: "#FFFFB81C",
    powerNum: "#FFFFB81C",
    dayText: "#FFFFFFFF",
    dateText: "#FFA80F27",
    secondHand: "hand_second_red",
    hub: "hub_gold",
    tickColor: (t) => interpHex([[227, 24, 55], [255, 184, 28], [255, 255, 255]], t),
  },
  chiefs_white_red: {
    dial: "dial_chiefs_white_red",
    digital: "#FFE31837",
    powerNum: "#FFFFFFFF",
    dayText: "#FFFFFFFF",
    dateText: "#FFFFFFFF",
    secondHand: "hand_second_gold",
    hub: "hub_red",
    tickColor: (t) => interpHex([[227, 24, 55], [255, 184, 28], [255, 255, 255]], t),
  },
  chiefs_red_red: {
    dial: "dial_chiefs_red_red",
    digital: "#FFFFB81C",
    powerNum: "#FFFFB81C",
    dayText: "#FFFFFFFF",
    dateText: "#FFFFFFFF",
    secondHand: "hand_second_gold",
    hub: "hub_red",
    tickColor: () => "#FFFFB81C",
  },
  chiefs_white_white: {
    dial: "dial_chiefs_white_white",
    digital: "#FFFFFFFF",
    powerNum: "#FFFFFFFF",
    dayText: "#FFFFFFFF",
    dateText: "#FF14171E",
    secondHand: "hand_second_red",
    hub: "hub_gold",
    tickColor: (t) => interpHex([[227, 24, 55], [255, 255, 255], [255, 184, 28]], t),
  },
};

const POWER_TICK_ANGLES = [-34, -29.5, -25, -20.5, -16, 16, 20.5, 25, 29.5, 34];
const DIGI_SIZES = [40, 44, 47, 50, 52];
const NUM_SIZES = [37, 42, 45, 48, 51];

function buildPowerTicksXml(theme) {
  const cx = 225, cy = 225, r1 = 87, r2 = 100;
  return POWER_TICK_ANGLES.map((deg, idx) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const x1 = (cx + Math.cos(a) * r1).toFixed(1);
    const y1 = (cy + Math.sin(a) * r1).toFixed(1);
    const x2 = (cx + Math.cos(a) * r2).toFixed(1);
    const y2 = (cy + Math.sin(a) * r2).toFixed(1);
    const threshold = (idx + 1) * 10 - 5;
    const color = theme.tickColor(idx / 9);
    return `
          <PartDraw x="0" y="0" width="450" height="450">
            <Transform target="alpha" value="([BATTERY_PERCENT] &gt;= ${threshold}) ? 255 : 0" />
            <Line startX="${x1}" startY="${y1}" endX="${x2}" endY="${y2}">
              <Stroke color="${color}" thickness="2.8" cap="ROUND" />
            </Line>
          </PartDraw>`;
  }).join("");
}

function buildDigitalClockPart(size, color) {
  const height = Math.round(size * 1.48);
  const y = Math.round(226 - height / 2);
  return `
            <PartText x="27" y="${y}" width="182" height="${height}">
              <Text align="CENTER">
                <Font family="SYNC_TO_DEVICE" size="${size}" weight="BOLD" color="${color}">
                  <Template>%s:%s<Parameter expression="[IS_24_HOUR_MODE] ? [HOUR_0_23_Z] : [HOUR_1_12_Z]" /><Parameter expression="[MINUTE_Z]" /></Template>
                </Font>
              </Text>
            </PartText>`;
}

function buildSizedDigitalClock(color) {
  return `
          <Condition>
            <Expressions>
              <Expression name="d40"><![CDATA[[CONFIGURATION.digital_size] == "40"]]></Expression>
              <Expression name="d44"><![CDATA[[CONFIGURATION.digital_size] == "44"]]></Expression>
              <Expression name="d47"><![CDATA[[CONFIGURATION.digital_size] == "47"]]></Expression>
              <Expression name="d52"><![CDATA[[CONFIGURATION.digital_size] == "52"]]></Expression>
            </Expressions>
            <Compare expression="d40">${buildDigitalClockPart(40, color)}</Compare>
            <Compare expression="d44">${buildDigitalClockPart(44, color)}</Compare>
            <Compare expression="d47">${buildDigitalClockPart(47, color)}</Compare>
            <Compare expression="d52">${buildDigitalClockPart(52, color)}</Compare>
            <Default>${buildDigitalClockPart(50, color)}</Default>
          </Condition>`;
}

function buildDialGroup(key) {
  const t = THEMES[key];
  return `
        <Group name="dial_group_${key}" x="0" y="0" width="450" height="450">
          <PartImage x="0" y="0" width="450" height="450">
            <Image resource="${t.dial}" />
          </PartImage>
          ${buildPowerTicksXml(t)}
          <!-- 12 o'clock POWER numeric percentage -->
          <PartText x="175" y="114" width="100" height="36">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="21" weight="BOLD" color="${t.powerNum}">
                <Template>%d<Parameter expression="[BATTERY_PERCENT]" /></Template>
              </Font>
            </Text>
          </PartText>
          <!-- 9 o'clock Digital Clock (configurable size, default 50px) -->
          ${buildSizedDigitalClock(t.digital)}
          <!-- 3 o'clock Day of Week (MON) -->
          <PartText x="275" y="207" width="66" height="36">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="19" weight="SEMI_BOLD" color="${t.dayText}">
                <Upper><Template>%s<Parameter expression="[DAY_OF_WEEK_S]" /></Template></Upper>
              </Font>
            </Text>
          </PartText>
          <!-- 3 o'clock Day of Month (28) -->
          <PartText x="345" y="207" width="44" height="36">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="21" weight="BOLD" color="${t.dateText}">
                <Template>%d<Parameter expression="[DAY]" /></Template>
              </Font>
            </Text>
          </PartText>
        </Group>`;
}

function buildSecondHandGroup(key) {
  const t = THEMES[key];
  return `
        <Group name="second_group_${key}" x="0" y="0" width="450" height="450">
          <Group name="sec_rot_${key}" x="180" y="0" width="90" height="450" pivotX="0.5" pivotY="0.5">
            <Transform target="angle" value="[SECOND_MILLISECOND] * 6" />
            <PartImage x="0" y="0" width="90" height="450">
              <Image resource="${t.secondHand}" />
            </PartImage>
          </Group>
          <PartImage x="203" y="203" width="44" height="44">
            <Image resource="${t.hub}" />
          </PartImage>
        </Group>`;
}

function buildNumeralOverlaysXml() {
  const options = NUM_SIZES.map(
    (sz) => `
      <ListOption id="${sz}">
        <PartImage x="0" y="0" width="450" height="450">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <Image resource="numerals_${sz}" />
        </PartImage>
        <PartImage x="0" y="0" width="450" height="450" alpha="0">
          <Variant mode="AMBIENT" target="alpha" value="255" />
          <Image resource="numerals_aod_${sz}" />
        </PartImage>
      </ListOption>`
  ).join("");
  return `
    <!-- LAYER 2B: Configurable Dial Numerals Overlay (Active + AOD, default 48px) -->
    <ListConfiguration id="numeral_size">${options}
    </ListConfiguration>`;
}

function buildRangedExpressions() {
  return `
        <Expressions>
          <Expression name="use_chiefs_rw">
            <![CDATA[(([CONFIGURATION.auto_chiefs] == "TRUE") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 10.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 11.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 0.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 1.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 10.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 11.5))]]>
          </Expression>
          <Expression name="use_chiefs_wr">
            <![CDATA[(([CONFIGURATION.auto_chiefs] == "TRUE") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 11.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 12.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 1.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 2.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 11.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 12.5))]]>
          </Expression>
          <Expression name="use_chiefs_rr">
            <![CDATA[(([CONFIGURATION.auto_chiefs] == "TRUE") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 12.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 13.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 2.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 3.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 12.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 13.5))]]>
          </Expression>
          <Expression name="use_chiefs_ww">
            <![CDATA[(([CONFIGURATION.auto_chiefs] == "TRUE") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 13.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 14.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 3.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 4.5)) || (([CONFIGURATION.theme_mode] == "chiefs") && ([COMPLICATION.RANGED_VALUE_VALUE] >= 13.5) && ([COMPLICATION.RANGED_VALUE_VALUE] < 14.5))]]>
          </Expression>
          <Expression name="use_chiefs_fallback">
            <![CDATA[[CONFIGURATION.theme_mode] == "chiefs"]]>
          </Expression>
          <Expression name="use_cyan">
            <![CDATA[[CONFIGURATION.theme_mode] == "cyan"]]>
          </Expression>
          <Expression name="use_spectrum">
            <![CDATA[[CONFIGURATION.theme_mode] == "spectrum"]]>
          </Expression>
        </Expressions>`;
}

function buildEmptyExpressions() {
  return `
        <Expressions>
          <Expression name="empty_chiefs">
            <![CDATA[[CONFIGURATION.theme_mode] == "chiefs"]]>
          </Expression>
          <Expression name="empty_cyan">
            <![CDATA[[CONFIGURATION.theme_mode] == "cyan"]]>
          </Expression>
          <Expression name="empty_spectrum">
            <![CDATA[[CONFIGURATION.theme_mode] == "spectrum"]]>
          </Expression>
        </Expressions>`;
}

const xml = `<?xml version="1.0" encoding="utf-8"?>
<WatchFace width="450" height="450" clipShape="CIRCLE">
  <UserConfigurations>
    <ListConfiguration
        id="theme_mode"
        displayName="theme_mode_label"
        screenReaderText="theme_mode_label"
        defaultValue="midnight">
      <ListOption id="midnight" displayName="theme_midnight_label" screenReaderText="theme_midnight_label" icon="opt_midnight" />
      <ListOption id="cyan" displayName="theme_cyan_label" screenReaderText="theme_cyan_label" icon="opt_cyan" />
      <ListOption id="spectrum" displayName="theme_spectrum_label" screenReaderText="theme_spectrum_label" icon="opt_spectrum" />
      <ListOption id="chiefs" displayName="theme_chiefs_label" screenReaderText="theme_chiefs_label" icon="opt_chiefs" />
    </ListConfiguration>
    <BooleanConfiguration
        id="auto_chiefs"
        displayName="auto_chiefs_label"
        screenReaderText="auto_chiefs_label"
        defaultValue="TRUE" />
    <ListConfiguration
        id="digital_size"
        displayName="digital_size_label"
        screenReaderText="digital_size_label"
        defaultValue="50">
      ${DIGI_SIZES.map((sz) => `<ListOption id="${sz}" displayName="digi_${sz}_label" screenReaderText="digi_${sz}_label" icon="opt_digi_${sz}" />`).join("\n      ")}
    </ListConfiguration>
    <ListConfiguration
        id="numeral_size"
        displayName="numeral_size_label"
        screenReaderText="numeral_size_label"
        defaultValue="48">
      ${NUM_SIZES.map((sz) => `<ListOption id="${sz}" displayName="num_${sz}_label" screenReaderText="num_${sz}_label" icon="opt_num_${sz}" />`).join("\n      ")}
    </ListConfiguration>
  </UserConfigurations>

  <Scene backgroundColor="#FF000000">

    <!-- LAYER 1: Dynamic Theme Dial Engine (Midnight Neon + Auto Chiefs Game-Day Uniforms) -->
    <ComplicationSlot
        x="0" y="0" width="450" height="450"
        slotId="1"
        name="theme_dial_slot"
        supportedTypes="RANGED_VALUE EMPTY"
        isCustomizable="FALSE">
      <BoundingBox x="0" y="0" width="450" height="450" />
      <DefaultProviderPolicy
          primaryProvider="com.allenhart.chiefsdata/com.allenhart.chiefsdata.ChiefsUniformComplicationService"
          primaryProviderType="RANGED_VALUE"
          defaultSystemProvider="SUNRISE_SUNSET"
          defaultSystemProviderType="EMPTY" />

      <Complication type="RANGED_VALUE">
        <Group name="interactive_dial_ranged" x="0" y="0" width="450" height="450">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <Condition>
            ${buildRangedExpressions()}
            <Compare expression="use_chiefs_rw">${buildDialGroup("chiefs_red_white")}</Compare>
            <Compare expression="use_chiefs_wr">${buildDialGroup("chiefs_white_red")}</Compare>
            <Compare expression="use_chiefs_rr">${buildDialGroup("chiefs_red_red")}</Compare>
            <Compare expression="use_chiefs_ww">${buildDialGroup("chiefs_white_white")}</Compare>
            <Compare expression="use_chiefs_fallback">${buildDialGroup("chiefs_red_white")}</Compare>
            <Compare expression="use_cyan">${buildDialGroup("cyan")}</Compare>
            <Compare expression="use_spectrum">${buildDialGroup("spectrum")}</Compare>
            <Default>${buildDialGroup("midnight")}</Default>
          </Condition>
        </Group>
      </Complication>

      <Complication type="EMPTY">
        <Group name="interactive_dial_empty" x="0" y="0" width="450" height="450">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <Condition>
            ${buildEmptyExpressions()}
            <Compare expression="empty_chiefs">${buildDialGroup("chiefs_red_white")}</Compare>
            <Compare expression="empty_cyan">${buildDialGroup("cyan")}</Compare>
            <Compare expression="empty_spectrum">${buildDialGroup("spectrum")}</Compare>
            <Default>${buildDialGroup("midnight")}</Default>
          </Condition>
        </Group>
      </Complication>
    </ComplicationSlot>

    <!-- LAYER 2: Ambient (AOD) Low-Power OLED Dial -->
    <Group name="ambient_dial_layer" x="0" y="0" width="450" height="450" alpha="0">
      <Variant mode="AMBIENT" target="alpha" value="255" />
      <PartImage x="0" y="0" width="450" height="450">
        <Image resource="dial_aod" />
      </PartImage>
      ${buildSizedDigitalClock("#88EEF4FF")}
      <PartText x="275" y="207" width="66" height="36">
        <Text align="CENTER">
          <Font family="SYNC_TO_DEVICE" size="19" weight="SEMI_BOLD" color="#88EEF4FF">
            <Upper><Template>%s<Parameter expression="[DAY_OF_WEEK_S]" /></Template></Upper>
          </Font>
        </Text>
      </PartText>
      <PartText x="345" y="207" width="44" height="36">
        <Text align="CENTER">
          <Font family="SYNC_TO_DEVICE" size="21" weight="BOLD" color="#AAEEF4FF">
            <Template>%d<Parameter expression="[DAY]" /></Template>
          </Font>
        </Text>
      </PartText>
    </Group>
${buildNumeralOverlaysXml()}

    <!-- LAYER 3: 6 o'clock Interactive Steps Complication Slot (Tappable & Editable) -->
    <ComplicationSlot
        x="145" y="278" width="160" height="74"
        slotId="0"
        name="steps_slot"
        displayName="steps_slot_label"
        screenReaderText="steps_slot_label"
        supportedTypes="SHORT_TEXT RANGED_VALUE EMPTY"
        isCustomizable="TRUE">
      <BoundingBox x="0" y="0" width="160" height="74" />
      <DefaultProviderPolicy
          defaultSystemProvider="STEP_COUNT"
          defaultSystemProviderType="SHORT_TEXT" />

      <Complication type="SHORT_TEXT">
        <Group name="steps_short_active" x="0" y="0" width="160" height="74">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <PartText x="0" y="4" width="160" height="38">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="25" weight="NORMAL" color="#FFE2ECFA">
                <Template>%s<Parameter expression="[COMPLICATION.TEXT]" /></Template>
              </Font>
            </Text>
          </PartText>
          <PartText x="0" y="42" width="160" height="24">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="14" weight="MEDIUM" color="#FF93A7C8">
                <Template>%s<Parameter expression="[COMPLICATION.TITLE]" /></Template>
              </Font>
            </Text>
          </PartText>
        </Group>
      </Complication>

      <Complication type="RANGED_VALUE">
        <Group name="steps_ranged_active" x="0" y="0" width="160" height="74">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <PartText x="0" y="4" width="160" height="38">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="25" weight="NORMAL" color="#FFE2ECFA">
                <Template>%s<Parameter expression="[COMPLICATION.TEXT]" /></Template>
              </Font>
            </Text>
          </PartText>
          <PartText x="0" y="42" width="160" height="24">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="14" weight="MEDIUM" color="#FF93A7C8">
                <Template>%s<Parameter expression="[COMPLICATION.TITLE]" /></Template>
              </Font>
            </Text>
          </PartText>
        </Group>
      </Complication>

      <Complication type="EMPTY">
        <Group name="steps_empty_active" x="0" y="0" width="160" height="74">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <PartText x="0" y="4" width="160" height="38">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="25" weight="NORMAL" color="#FFE2ECFA">
                <Template>%d<Parameter expression="[STEP_COUNT]" /></Template>
              </Font>
            </Text>
          </PartText>
          <PartText x="0" y="42" width="160" height="24">
            <Text align="CENTER">
              <Font family="SYNC_TO_DEVICE" size="14" weight="MEDIUM" color="#FF93A7C8">
                <![CDATA[Steps]]>
              </Font>
            </Text>
          </PartText>
        </Group>
      </Complication>
    </ComplicationSlot>

    <!-- LAYER 4: Skeletonized Analog Hour & Minute Hands -->
    <AnalogClock x="0" y="0" width="450" height="450">
      <HourHand resource="hand_hour" x="180" y="0" width="90" height="450" pivotX="0.5" pivotY="0.5">
        <Variant mode="AMBIENT" target="alpha" value="0" />
      </HourHand>
      <MinuteHand resource="hand_minute" x="180" y="0" width="90" height="450" pivotX="0.5" pivotY="0.5">
        <Variant mode="AMBIENT" target="alpha" value="0" />
      </MinuteHand>
      <HourHand resource="hand_hour_aod" x="180" y="0" width="90" height="450" pivotX="0.5" pivotY="0.5" alpha="0">
        <Variant mode="AMBIENT" target="alpha" value="255" />
      </HourHand>
      <MinuteHand resource="hand_minute_aod" x="180" y="0" width="90" height="450" pivotX="0.5" pivotY="0.5" alpha="0">
        <Variant mode="AMBIENT" target="alpha" value="255" />
      </MinuteHand>
    </AnalogClock>

    <!-- LAYER 5: Dynamic Themed Second Hand (with Anatomical Heart Counterweight) + Pinion Hub -->
    <ComplicationSlot
        x="0" y="0" width="450" height="450"
        slotId="2"
        name="theme_hand_slot"
        supportedTypes="RANGED_VALUE EMPTY"
        isCustomizable="FALSE">
      <BoundingBox x="0" y="0" width="450" height="450" />
      <DefaultProviderPolicy
          primaryProvider="com.allenhart.chiefsdata/com.allenhart.chiefsdata.ChiefsUniformComplicationService"
          primaryProviderType="RANGED_VALUE"
          defaultSystemProvider="SUNRISE_SUNSET"
          defaultSystemProviderType="EMPTY" />

      <Complication type="RANGED_VALUE">
        <Group name="interactive_hand_ranged" x="0" y="0" width="450" height="450">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <Condition>
            ${buildRangedExpressions()}
            <Compare expression="use_chiefs_rw">${buildSecondHandGroup("chiefs_red_white")}</Compare>
            <Compare expression="use_chiefs_wr">${buildSecondHandGroup("chiefs_white_red")}</Compare>
            <Compare expression="use_chiefs_rr">${buildSecondHandGroup("chiefs_red_red")}</Compare>
            <Compare expression="use_chiefs_ww">${buildSecondHandGroup("chiefs_white_white")}</Compare>
            <Compare expression="use_chiefs_fallback">${buildSecondHandGroup("chiefs_red_white")}</Compare>
            <Compare expression="use_cyan">${buildSecondHandGroup("cyan")}</Compare>
            <Compare expression="use_spectrum">${buildSecondHandGroup("spectrum")}</Compare>
            <Default>${buildSecondHandGroup("midnight")}</Default>
          </Condition>
        </Group>
      </Complication>

      <Complication type="EMPTY">
        <Group name="interactive_hand_empty" x="0" y="0" width="450" height="450">
          <Variant mode="AMBIENT" target="alpha" value="0" />
          <Condition>
            ${buildEmptyExpressions()}
            <Compare expression="empty_chiefs">${buildSecondHandGroup("chiefs_red_white")}</Compare>
            <Compare expression="empty_cyan">${buildSecondHandGroup("cyan")}</Compare>
            <Compare expression="empty_spectrum">${buildSecondHandGroup("spectrum")}</Compare>
            <Default>${buildSecondHandGroup("midnight")}</Default>
          </Condition>
        </Group>
      </Complication>
    </ComplicationSlot>

    <!-- LAYER 6: Ambient Center Hub -->
    <PartImage name="hub_ambient" x="203" y="203" width="44" height="44" alpha="0">
      <Variant mode="AMBIENT" target="alpha" value="255" />
      <Image resource="hub_aod" />
    </PartImage>

  </Scene>
</WatchFace>
`;

fs.writeFileSync(outPath, xml, "utf8");
console.log(`Generated ${outPath} (${(xml.length / 1024).toFixed(1)} KB)`);
