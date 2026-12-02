export interface Lesson {
  title: string;
  short: string;
  steps: { action: string; detail: string }[];
  tip: string;
  repeats: number;
}

export const lessons: Lesson[] = [
  {
    title: "The slip knot",
    short: "Slip knot",
    repeats: 1,
    steps: [
      {
        action: "Cross the yarn",
        detail:
          "Leave a handspan of tail. Cross the strand from the ball over the tail to make a ring.",
      },
      {
        action: "Pull a loop through",
        detail:
          "Pinch the crossing. Reach through the ring and draw a fold of the ball strand towards you.",
      },
      {
        action: "Place the loop",
        detail:
          "Slip the new loop onto the left needle. Hold the tail and pull the loop up to close the original ring.",
      },
      {
        action: "Set the tension",
        detail:
          "Tug the strand from the ball until the loop hugs the needle shaft and still slides. This is stitch one.",
      },
    ],
    tip: "The working yarn leads back to the ball. Pinch the short tail in your palm to keep track of it.",
  },
  {
    title: "Knitted cast-on",
    short: "Cast on",
    repeats: 3,
    steps: [
      {
        action: "Insert the needle",
        detail:
          "Keep the yarn behind the needles. Enter the front of the nearest loop with the right tip, aiming away from you.",
      },
      {
        action: "Wrap the yarn",
        detail:
          "Wind the working yarn once around the right needle, counterclockwise as you look at its point.",
      },
      {
        action: "Draw up a loop",
        detail:
          "Catch the wrap with the right tip. Bring it through towards you, keeping the original loop on the left needle.",
      },
      {
        action: "Mount the new loop",
        detail:
          "Open the new loop on the right tip. Slide the left tip into its front and withdraw the right needle. Count one more stitch.",
      },
    ],
    tip: "Work into the newest loop each time. Form each stitch around the full width of the needle so the edge can stretch.",
  },
  {
    title: "The knit stitch",
    short: "Knit",
    repeats: 4,
    steps: [
      {
        action: "Insert from the front",
        detail:
          "With the working yarn behind the fabric, enter the front leg of the next left-hand stitch from left to right, away from you.",
      },
      {
        action: "Wrap the yarn",
        detail:
          "Bring the working yarn around the right point once, counterclockwise looking at the tip.",
      },
      {
        action: "Pull through",
        detail:
          "Steer the point back through the same stitch towards you, catching your wrap to form a new loop.",
      },
      {
        action: "Slide off",
        detail:
          "Keep the new loop on the right needle. Ease the old stitch off the left tip. One stitch has changed hands.",
      },
    ],
    tip: "At the end of a row, turn the fabric and put the full needle in your left hand. Knitting every row makes garter ridges.",
  },
  {
    title: "The purl stitch",
    short: "Purl",
    repeats: 4,
    steps: [
      {
        action: "Insert from the right",
        detail:
          "Bring the yarn between the tips to the front. Insert the right tip from right to left through the front of the next loop.",
      },
      {
        action: "Wrap the yarn",
        detail:
          "With the right needle in front of the left, carry the yarn over and around the right point, counterclockwise looking at its tip.",
      },
      {
        action: "Push the loop through",
        detail:
          "Guide the right point back through the old stitch, away from you. Take the wrap with it.",
      },
      {
        action: "Slide off",
        detail:
          "Hold the new stitch on the right needle as the old one leaves the left. A little bump sits below the new loop.",
      },
    ],
    tip: "Knit a row on the smooth face and purl back on the bumpy face. This makes stockinette, with columns of Vs on the outside.",
  },
  {
    title: "A Christmas stripe",
    short: "Change colour",
    repeats: 1,
    steps: [
      {
        action: "Turn the work",
        detail:
          "Finish a purl row in the main colour. Turn the smooth side towards you and hold the full needle in your left hand.",
      },
      {
        action: "Pick up cream",
        detail:
          "Leave the old yarn at the row edge. Hold the new cream strand behind the work with a 15 cm tail.",
      },
      {
        action: "Knit in cream",
        detail:
          "Insert the right tip into the first stitch. Wrap the cream ball strand, draw it through, then slip the old stitch off.",
      },
      {
        action: "Work the stripe",
        detail:
          "Knit to the far edge. Turn and purl back in cream. The main yarn is waiting where the stripe began.",
      },
    ],
    tip: "Hold the loose tail for the first few stitches. Drop cream and pick the main yarn back up to change colour again.",
  },
  {
    title: "Bind off the edge",
    short: "Bind off",
    repeats: 3,
    steps: [
      {
        action: "Make two loops",
        detail:
          "Knit until there are two stitches on your right needle. After the first pass, one stitch is already there.",
      },
      {
        action: "Lift the older loop",
        detail:
          "Insert your left point into the older stitch on the right needle. It sits farther from the right tip.",
      },
      {
        action: "Pass it over",
        detail:
          "Lift that older stitch up and over the newer stitch, keeping the newer loop on the right needle.",
      },
      {
        action: "Release the loop",
        detail:
          "Let the lifted loop clear the right tip. One live stitch remains. Knit one more stitch before the next pass.",
      },
    ],
    tip: "At the very last stitch, cut a 20 cm tail, pull it through the remaining loop and snug it gently.",
  },
  {
    title: "Sew the sweater",
    short: "Seams",
    repeats: 1,
    steps: [
      {
        action: "Join the shoulders",
        detail:
          "Place the front and back smooth sides together. With a blunt yarn needle, whipstitch the outer four stitches on each shoulder.",
      },
      {
        action: "Attach the sleeves",
        detail:
          "Open the body flat. Centre each sleeve’s bound-off edge over a shoulder seam. Sew half to the front and half to the back.",
      },
      {
        action: "Close the sides",
        detail:
          "Fold the sweater inside out. Sew each cuff edge to the armpit, then down the side to the hem. Keep cuffs and hem open.",
      },
      {
        action: "Weave in tails",
        detail:
          "On the inside, thread each tail under several nearby stitches, then back through neighbours. Trim the ends and turn the sweater out.",
      },
    ],
    tip: "For a whipstitch, pass the yarn needle through both edges, circle back over them and repeat. Keep the seam soft enough to flex.",
  },
];

export const handbook = `
<h3>Take it to your needles</h3>
<p>Make a tiny Christmas pullover for the tree. You’ll knit four flat rectangles, then sew them together. The simulator samples the motions. Follow the counts here for the wool version.</p>
<h3>Your kit</h3>
<p>A pair of 4.5 mm needles, smooth worsted-weight wool in your main colour and cream, a blunt yarn needle, scissors and a ruler. At 20 stitches per 10 cm, the front measures about 10 cm across. A different gauge changes the size of your ornament.</p>
<h3>Front and back · make two</h3>
<ol>
<li>Make a slip knot in the main colour. Use the knitted cast-on until you have <strong>20 stitches</strong> in total.</li>
<li>Knit all 20 stitches on each of rows 1–4, turning after every row. The garter ridges form the hem.</li>
<li>Rows 5–12 form stockinette. Knit every odd row with the smooth side facing you. Purl every even row with the bumpy side facing you.</li>
<li>At row 13, switch to cream and knit across. Purl row 14 in cream. Resume the main colour for rows 15–18, keeping the same knit/purl rhythm. Work rows 19–20 in cream, then rows 21–28 in the main colour. Leave 15 cm tails wherever you cut a strand.</li>
<li>Turn and bind off loosely in knit stitch. Pull the tail through the final loop. Make a second matching panel.</li>
</ol>
<h3>Sleeves · make two</h3>
<p>Cast on <strong>14 stitches</strong> in the main colour. Knit four rows for the cuff. Knit row 5 and purl row 6. Repeat those two rows four more times, ending on row 14. Bind off loosely in knit stitch.</p>
<h3>Put it together</h3>
<ol>
<li>Hold the body panels with their smooth faces touching. Sew the outer four stitches at each shoulder, leaving the middle 12 stitches open for the neck.</li>
<li>Open out the panels. Centre the top of a sleeve at a shoulder. Pin the midpoint and ends so the sleeve edge runs equal distances down the front and back. Whipstitch the edges together, easing the stitches evenly. Repeat on the other side.</li>
<li>Fold at the shoulders with smooth faces together. Sew from each cuff to the armpit and on to the hem. Leave the neck, cuff ends and bottom open.</li>
<li>Weave the tails into the inside of the fabric, turn the sweater right side out, then thread a short hanging loop through the back of the neck.</li>
</ol>
<h3>Add the Christmas motifs</h3>
<p>Before sewing the panels together, embroider on the smooth side using duplicate stitch. Thread a blunt needle with cream yarn. Come up at the bottom of a red V, slide under both arms of the V immediately above it, then go down through your starting hole. The cream strand covers the original V. Leave a tail to weave in.</p>
<p>For a little snowflake, copy this chart onto five stitches across five rows. Each × covers one red V. Start with the bottom row and work upwards. Centre a motif between the stripes, or repeat it across the chest.</p>
<pre aria-label="Five-row snowflake chart">× · × · ×
· × × × ·
× × × × ×
· × × × ·
× · × · ×</pre>
<h3>Read your stitches</h3>
<p><strong>A loop too tight?</strong> Size the next stitch on the needle shaft and relax the yarn in your hand. <strong>An extra stitch?</strong> Count the loops after each row. Moving yarn over a needle makes an extra loop. Pass yarn between the tips when switching between knit and purl.</p>
<h3>Watch real hands</h3>
<p><a href="https://tutorials.knitpicks.com/knitted-cast-on/" target="_blank" rel="noopener noreferrer">Knitted cast-on · Knit Picks</a></p>
<p><a href="https://www.purlsoho.com/create/learn-to-knit/" target="_blank" rel="noopener noreferrer">Casting on, knitting and purling · Purl Soho</a></p>
<p><a href="https://www.purlsoho.com/create/basic-bind-off/" target="_blank" rel="noopener noreferrer">Basic bind-off · Purl Soho</a></p>
<p><a href="https://www.purlsoho.com/create/whipstitch/" target="_blank" rel="noopener noreferrer">Whipstitch · Purl Soho</a></p>
`;
