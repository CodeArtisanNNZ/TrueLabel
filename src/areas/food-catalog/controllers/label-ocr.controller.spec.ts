import { Request } from 'express';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { LabelOcrService } from '../services/label-ocr.service';
import { LabelOcrController } from './label-ocr.controller';

describe('F24 thin controller', () => {
  const challenge = { token:'a'.repeat(64), userId:2, expiresAt:1234 };
  const mock = { beginReview:jest.fn(() => challenge), getUploadSettings:jest.fn(() => ({ocrEnabled:false,maxFileMb:5})), extract:jest.fn(), confirm:jest.fn() };
  const controller = new LabelOcrController(mock as unknown as LabelOcrService);
  const request = () => ({session:{user:{id:2,role:'consumer'}}}) as unknown as Request;
  it('requires consumer or manufacturer role', () => expect(Reflect.getMetadata(ROLES_KEY, LabelOcrController)).toEqual(['consumer','manufacturer']));
  it('opens the form with a session review token and config only', () => {
    const req = request();
    expect(controller.open(req)).toMatchObject({ reviewToken:challenge.token,ocrEnabled:false,maxFileMb:5 });
    expect(req.session.labelOcrReview).toEqual(challenge);
  });
  it('returns extraction for review without hashing/persisting text', async () => {
    const req = request();
    const file = { buffer: Buffer.from('test'), mimetype:'image/png' };
    mock.extract.mockResolvedValue({ status:'ready',text:'Milk',confidence:85,message:'Review' });
    expect(await controller.extract(file,req)).toMatchObject({status:'ready',reviewToken:challenge.token});
    expect(mock.extract).toHaveBeenCalledWith(file);
    expect(req.session.labelOcrReview).toEqual(challenge);
  });
  it('passes the corrected DTO and session challenge to orchestration', async () => {
    const req = request();
    req.session.labelOcrReview = challenge;
    const dto = {reviewToken:challenge.token,confirmed:'yes' as const,text:'Ingredients: corrected'};
    mock.confirm.mockResolvedValue({ ingredients:['corrected'] });
    expect(await controller.confirm(dto,req)).toMatchObject({analysis:{ingredients:['corrected']}});
    expect(mock.confirm).toHaveBeenCalledWith(2,challenge,dto);
  });
});
