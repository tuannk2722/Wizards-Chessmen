import { checkStatic } from './scale-static.mjs'

await checkStatic({
  mode:'bishop',type:'b',caption:'Tượng ứng viên',rear:'rear63',cutaway:'thumb',
  details:['book','crozier','seam','cuffs','hem','under'],
  async inspect({body,fabric,show,sheet}) {
    await show([body,'bishop_book','bishop_crozier'])
    await sheet('hands',['book','crozier','thumb','palm','cuffs','seam'])
    await show([body,fabric,'bishop_cope'])
    await sheet('cope',['seam','oblique','back','hem'])
    await show([body,fabric,'bishop_bodysleeveL','bishop_bodysleeveR'])
    await sheet('sleeves',['front','cuffs','right','left'])
  }
})
