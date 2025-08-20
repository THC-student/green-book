/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        myGreen: "#FF2442",
        myGray: "#D3D3D3",
        myWhite: "#FEFEFE",
        myBackGround: "#F5F5F5",
        myYellow:'#FCBD54',
        myBlack:'#3d3e43'
      },
    },
  },
  plugins: [],
}