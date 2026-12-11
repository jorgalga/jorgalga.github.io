<template>
  <RouterView />
</template>

<style>
@font-face {
  font-family: 'made_evolve_sans_evobold';
  src: url('/static/fonts/made_evolve_sans_bold_evo_personal_use-webfont.woff2') format('woff2'),
       url('/static/fonts/made_evolve_sans_bold_evo_personal_use-webfont.woff') format('woff');
}
@font-face {
  font-family: 'Gilroy';
  src: url('/static/fonts/Gilroy-Light.woff2') format('woff2'),
       url('/static/fonts/Gilroy-Light.woff') format('woff');
  font-weight: 300;
  font-display: swap;
}
@font-face {
  font-family: 'Gilroy';
  src: url('/static/fonts/Gilroy-ExtraBold.woff2') format('woff2'),
       url('/static/fonts/Gilroy-ExtraBold.woff') format('woff');
  font-weight: 800;
  font-display: swap;
}

body, html {
  margin: 0;
}
#app {
  font-family: 'Gilroy';
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: aliceblue;
  text-align: center;
  height: 100vh;
  width: 100%;
  position: fixed;
  overflow-y: scroll;
}
#app.no-scroll {
  overflow-y: hidden;
}
h1, h2, h3, p {
  font-family: 'Gilroy';
  line-height: 1.5;
  margin: 0;
}
h1 {
  text-transform: uppercase;
  font-weight: 800;
  font-size: 44px;
  transform: scale(0.8);
}
h2, h3, p {
  margin-bottom: 20px;
}
h2 {
  font-size: 34px;
  font-weight: 800;
  letter-spacing: 1px;
}
h3 {
  font-size: 26px;
  font-weight: 300;
  letter-spacing: 1px;
}
p {
  font-weight: 100;
  font-size: 20px;
}
@media only screen and (max-width: 600px) {
  h1 {
    text-align: left;
  }
}
.btn {
  margin: 30px 0 0;
  background-color: #07889b;
  padding: 10px 20px;
  display: inline-block;
  text-decoration: none;
  font-weight: 800;
  text-transform: uppercase;
  font-size: 26px;
  letter-spacing: 2px;
  color: white;
  cursor: pointer;
}
</style>
