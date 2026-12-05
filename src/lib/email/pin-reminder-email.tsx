import type { ReactNode } from "react";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { EMAIL_BRAND, NMC_RENEWAL_URL, WCEA_COURSES_URL, formatExpiryDate } from "@/lib/email/brand";
import type { PinReminderSlot } from "@/lib/people/pin-reminders";

export type PinReminderEmailProps = {
  firstName: string;
  daysLeft: number;
  slot: PinReminderSlot;
  year: number;
  logoUrl: string;
};

const WCEA_TIP = "Open CPD courses on WCEA";
const NMC_TIP = "Renew your PIN on the NMC Practitioners Portal";
const HEADING = "Renew Your NMC PIN";

function milestone(slot: PinReminderSlot): string {
  switch (slot) {
    case 21:
      return "Three Weeks to Go";
    case 14:
      return "Two Weeks to Go";
    case 7:
      return "One Week to Go";
    default: {
      const unreachable: never = slot;
      return unreachable;
    }
  }
}

function copy({ firstName, daysLeft, slot, year }: PinReminderEmailProps) {
  const expiry = formatExpiryDate(year);
  const lapse =
    slot === 7 ? ` Please finish this week so it does not lapse on ${expiry}.` : "";
  return {
    expiry,
    intro: `Hello ${firstName}, your Nursing and Midwifery Council PIN expires on ${expiry}. You have ${daysLeft} days left to renew it. A valid PIN is required to practice, and to stay compliant to work on the mine.${lapse}`,
    cpd: "Earn your CPD points on the WCEA app first by completing the courses for your cadre. The points are posted to your NMC profile.",
    renewed: "Already renewed? Submit to your FAP Supervisor to update your expiry date.",
  };
}

export function pinReminderSubject(daysLeft: number, year: number): string {
  return `Your PIN expires in ${daysLeft} days — ${formatExpiryDate(year)}`;
}

export function pinReminderText(props: PinReminderEmailProps): string {
  const { intro, cpd, renewed } = copy(props);
  return [
    intro,
    "",
    cpd,
    `WCEA courses: ${WCEA_COURSES_URL}`,
    "",
    `Renew your PIN: ${NMC_RENEWAL_URL}`,
    "",
    renewed,
    "",
    `© ${new Date().getFullYear()} MineAid HMS. All rights reserved.`,
  ].join("\n");
}

function Band({
  backgroundColor,
  padding,
  align = "left",
  children,
}: {
  backgroundColor: string;
  padding: string;
  align?: "left" | "center";
  children: ReactNode;
}) {
  return (
    <Section style={{ backgroundColor }}>
      <Row>
        <Column align={align} style={{ padding, textAlign: align }}>
          {children}
        </Column>
      </Row>
    </Section>
  );
}

export function PinReminderCard(props: PinReminderEmailProps) {
  const { firstName, daysLeft, slot, year, logoUrl } = props;
  const { expiry, cpd } = copy(props);
  const lapse =
    slot === 7 ? ` Please finish this week so it does not lapse on ${expiry}.` : "";

  return (
    <Container style={card}>
      <Band backgroundColor={EMAIL_BRAND.header} padding="24px 32px" align="center">
        <Img src={logoUrl} alt="MineAid HMS" width="280" style={logo} />
      </Band>

      <Band backgroundColor={EMAIL_BRAND.white} padding="28px 32px 24px">
        <Text style={eyebrow}>{milestone(slot)}</Text>
        <Heading style={title}>{HEADING}</Heading>
        <Text style={paragraph}>
          Hello {firstName}, your Nursing and Midwifery Council PIN expires on <strong>{expiry}</strong>.
          You have <strong style={highlight}>{daysLeft} days</strong> left to renew it. A valid PIN is
          required to practice, and to stay compliant to work on the mine.{lapse}
        </Text>
        <Text style={paragraph}>{cpd}</Text>
        <Row style={{ marginTop: "8px" }}>
          <Column style={{ width: "50%", paddingRight: "8px" }}>
            <Button href={WCEA_COURSES_URL} title={WCEA_TIP} style={navyButton}>
              Earn CPD on WCEA App
            </Button>
          </Column>
          <Column style={{ width: "50%", paddingLeft: "8px" }}>
            <Button href={NMC_RENEWAL_URL} title={NMC_TIP} style={accentButton}>
              Renew PIN on NMC Portal
            </Button>
          </Column>
        </Row>
        <Text style={note}>
          Already renewed? Submit to your <strong>FAP Supervisor</strong> to update your expiry date.
        </Text>
      </Band>

      <Band backgroundColor={EMAIL_BRAND.header} padding="16px 32px" align="center">
        <Text style={footerText}>© {year} MineAid HMS. All rights reserved.</Text>
      </Band>
    </Container>
  );
}

export function PinReminderEmail(props: PinReminderEmailProps) {
  const { expiry } = copy(props);
  return (
    <Html lang="en">
      <Head />
      <Preview>
        {`${props.daysLeft} days left. Your PIN expires on ${expiry}. Earn your CPD points on WCEA, then renew on the NMC portal.`}
      </Preview>
      <Body style={body}>
        <PinReminderCard {...props} />
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: EMAIL_BRAND.canvas,
  fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  margin: 0,
  padding: "32px 16px",
};

const card = {
  backgroundColor: EMAIL_BRAND.white,
  borderRadius: "12px",
  margin: "0 auto",
  maxWidth: "560px",
};

const logo = {
  display: "block" as const,
  height: "auto",
  margin: "0 auto",
  maxWidth: "100%",
  width: "280px",
};

const eyebrow = {
  color: EMAIL_BRAND.muted,
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  margin: "0 0 8px",
  textTransform: "uppercase" as const,
};

const title = {
  color: EMAIL_BRAND.navy,
  fontSize: "26px",
  fontWeight: 700,
  letterSpacing: "-0.03em",
  lineHeight: "1.25",
  margin: "0 0 16px",
};

const highlight = {
  color: EMAIL_BRAND.accent,
};

const paragraph = {
  color: "#334155",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 14px",
};

const note = {
  color: EMAIL_BRAND.muted,
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "18px 0 0",
};

const buttonBase = {
  borderRadius: "8px",
  color: EMAIL_BRAND.white,
  display: "block" as const,
  fontSize: "14px",
  fontWeight: 700,
  padding: "12px 10px",
  textAlign: "center" as const,
  textDecoration: "none",
  width: "100%",
};

const navyButton = {
  ...buttonBase,
  backgroundColor: EMAIL_BRAND.navy,
};

const accentButton = {
  ...buttonBase,
  backgroundColor: EMAIL_BRAND.accent,
};

const footerText = {
  color: EMAIL_BRAND.muted,
  fontSize: "13px",
  lineHeight: "1.4",
  margin: 0,
  textAlign: "center" as const,
};
